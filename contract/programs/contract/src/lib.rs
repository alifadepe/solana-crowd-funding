use anchor_lang::prelude::*;

declare_id!("CXueNRniULH59ViMwGnw8XFy38uZf4X2wRCpjaeR2Pcb");

/// The core module for the Solana Crowdfunding Platform.
#[program]
pub mod contract {
    use super::*;

    /// Initializes a new crowdfunding campaign.
    /// 
    /// # Arguments
    /// * `ctx` - The execution context containing the accounts.
    /// * `goal` - The funding goal in lamports.
    /// * `deadline` - The Unix timestamp when the campaign ends.
    pub fn create_campaign(ctx: Context<CreateCampaign>, goal: u64, deadline: i64) -> Result<()> {
        let campaign = &mut ctx.accounts.campaign;
        
        require!(deadline > Clock::get()?.unix_timestamp, ErrorCode::InvalidDeadline);
        
        campaign.creator = ctx.accounts.creator.key();
        campaign.goal = goal;
        campaign.raised = 0;
        campaign.deadline = deadline;
        campaign.claimed = false;

        msg!("Campaign created: goal={}, deadline={}", goal, deadline);
        Ok(())
    }

    /// Contributes lamports to a specific campaign.
    /// 
    /// Funds are securely locked in a PDA vault until the deadline.
    /// 
    /// # Arguments
    /// * `ctx` - The execution context.
    /// * `amount` - The amount of lamports to contribute.
    pub fn contribute(ctx: Context<Contributor>, amount: u64) -> Result<()> {
        let campaign = &mut ctx.accounts.campaign;
        let contribution = &mut ctx.accounts.contribution;

        // Ensure contributions are only accepted before the deadline.
        require!(Clock::get()?.unix_timestamp < campaign.deadline, ErrorCode::CampaignEnded);

        let system_program = ctx.accounts.system_program.to_account_info();
        let from = ctx.accounts.donor.to_account_info();
        let to = ctx.accounts.vault.to_account_info();

        let transfer_instruction = anchor_lang::solana_program::system_instruction::transfer(
            &from.key(),
            &to.key(),
            amount,
        );
        anchor_lang::solana_program::program::invoke(
            &transfer_instruction,
            &[from, to, system_program],
        )?;

        // Safely add the raised amount to prevent math bounds overflow.
        campaign.raised = campaign.raised.checked_add(amount).ok_or(ErrorCode::MathOverflow)?;
        
        contribution.donor = ctx.accounts.donor.key();
        contribution.amount = contribution.amount.checked_add(amount).ok_or(ErrorCode::MathOverflow)?;
        
        msg!("Contributed: {} lamports, total={}", amount, campaign.raised);
        Ok(())
    }

    /// Withdraws all funds from the campaign to the creator.
    /// 
    /// This instruction will only succeed if the deadline has passed and the funding goal was met.
    pub fn withdraw(ctx: Context<Withdraw>) -> Result<()> {
        let campaign = &mut ctx.accounts.campaign;
        let current_time = Clock::get()?.unix_timestamp;

        require!(campaign.raised >= campaign.goal, ErrorCode::GoalNotReached);
        require!(current_time >= campaign.deadline, ErrorCode::DeadlineNotReached);
        require!(!campaign.claimed, ErrorCode::AlreadyClaimed);
        
        let vault_lamports = ctx.accounts.vault.lamports();
        let campaign_key = campaign.key();
        let vault_bump = ctx.bumps.vault;

        // Vault string seed requires the vault bump to sign transactions.
        let signer_seeds: &[&[&[u8]]] = &[&[
            b"vault",
            campaign_key.as_ref(),
            &[vault_bump],
        ]];
        
        anchor_lang::solana_program::program::invoke_signed(
            &anchor_lang::solana_program::system_instruction::transfer(
                &ctx.accounts.vault.key(),
                &ctx.accounts.creator.key(),
                vault_lamports,
            ),
            &[
                ctx.accounts.vault.to_account_info(),
                ctx.accounts.creator.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
            signer_seeds,
        )?;

        // Update state to prevent double execution context bugs
        campaign.claimed = true;
        msg!("Withdrawn: {} lamports", vault_lamports);
        Ok(())
    }

    /// Refunds a donor their contribution if the campaign failed.
    /// 
    /// This instruction will only succeed if the deadline has passed and the funding goal was NOT met.
    pub fn refund(ctx: Context<Refund>) -> Result<()> {
        let campaign = &ctx.accounts.campaign;
        let contribution = &mut ctx.accounts.contribution;
        let current_time = Clock::get()?.unix_timestamp;

        require!(campaign.raised < campaign.goal, ErrorCode::GoalReached);
        require!(current_time >= campaign.deadline, ErrorCode::DeadlineNotReached);
        require!(contribution.amount > 0, ErrorCode::NoContributionOrAlreadyRefunded);

        let amount_to_refund = contribution.amount;
        let campaign_key = campaign.key();
        let vault_bump = ctx.bumps.vault;

        let signer_seeds: &[&[&[u8]]] = &[&[
            b"vault",
            campaign_key.as_ref(),
            &[vault_bump],
        ]];

        anchor_lang::solana_program::program::invoke_signed(
            &anchor_lang::solana_program::system_instruction::transfer(
                &ctx.accounts.vault.key(),
                &ctx.accounts.donor.key(),
                amount_to_refund,
            ),
            &[
                ctx.accounts.vault.to_account_info(),
                ctx.accounts.donor.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
            signer_seeds,
        )?;

        // Zero out the user's contribution to safely prevent double refunds
        contribution.amount = 0; 
        
        msg!("Refunded: {} lamports", amount_to_refund);
        Ok(())
    }
}

/// Accounts required to initialize a new campaign.
#[derive(Accounts)]
pub struct CreateCampaign<'info> {
    /// The campaign PDA instance to store settings.
    #[account(init, payer = creator, space = 8 + 32 + 8 + 8 + 8 + 1)]
    pub campaign: Account<'info, Campaign>,
    /// The wallet initializing and owning the campaign.
    #[account(mut)]
    pub creator: Signer<'info>,
    /// Solana native system program required for account initialization.
    pub system_program: Program<'info, System>,
}

/// Accounts required to make a contribution.
#[derive(Accounts)]
pub struct Contributor<'info> {
    /// The active campaign being funded.
    #[account(mut)]
    pub campaign: Account<'info, Campaign>,
    /// The PDA tracking how much this specific donor has contributed.
    #[account(
        init_if_needed,
        payer = donor,
        space = 8 + 32 + 8,
        seeds = [b"contribution", campaign.key().as_ref(), donor.key().as_ref()],
        bump
    )]
    pub contribution: Account<'info, Contribution>,
    /// The secure vault PDA holding all the deposited SOL.
    /// CHECK: Safe since PDA is deterministically checked via seeds.
    #[account(
        mut,
        seeds = [b"vault", campaign.key().as_ref()],
        bump
    )]
    pub vault: AccountInfo<'info>,
    /// The wallet contributing the un-escrowed funds.
    #[account(mut)]
    pub donor: Signer<'info>,
    pub system_program: Program<'info, System>,
}

/// Accounts required for the creator to withdraw funds.
#[derive(Accounts)]
pub struct Withdraw<'info> {
    /// The successful campaign being withdrawn from.
    #[account(mut, has_one = creator)]
    pub campaign: Account<'info, Campaign>,
    /// The vault PDA containing the SOL.
    /// CHECK: Validated securely via constraint seeds.
    #[account(
        mut,
        seeds = [b"vault", campaign.key().as_ref()],
        bump
    )]
    pub vault: AccountInfo<'info>,
    /// The auth signature of the campaign creator.
    #[account(mut)]
    pub creator: Signer<'info>,
    pub system_program: Program<'info, System>,
}

/// Accounts required for a donor to receive a refund.
#[derive(Accounts)]
pub struct Refund<'info> {
    /// The failed campaign being refunded from.
    pub campaign: Account<'info, Campaign>,
    /// The contribution record to check and zero-out.
    #[account(
        mut,
        seeds = [b"contribution", campaign.key().as_ref(), donor.key().as_ref()],
        bump,
        has_one = donor
    )]
    pub contribution: Account<'info, Contribution>,
    /// The vault PDA currently escrowing the funds.
    /// CHECK: PDA checked via predictable derivation seeds.
    #[account(
        mut,
        seeds = [b"vault", campaign.key().as_ref()],
        bump
    )]
    pub vault: AccountInfo<'info>,
    /// The wallet receiving the SOL return.
    #[account(mut)]
    pub donor: Signer<'info>,
    pub system_program: Program<'info, System>,
}

/// Core data struct tracking the lifecycle of a single Crowdfunding campaign.
#[account]
pub struct Campaign {
    /// Public key of the wallet that created the campaign.
    pub creator: Pubkey,
    /// Targeted funding amount in lamports.
    pub goal: u64,
    /// Total lamports currently deposited.
    pub raised: u64,
    /// Timestamp boundary where contributions halt and withdrawals/refunds unlock.
    pub deadline: i64,
    /// Flag indicating if the creator has successfully withdrawn the vault.
    pub claimed: bool,
}

/// Personal data struct linking a single donor to backings for a Campaign.
#[account]
pub struct Contribution {
    /// Public key of the contributing wallet.
    pub donor: Pubkey,
    /// Total amount in lamports contributed by the donor so far.
    pub amount: u64,
}

/// Program specific execution errors.
#[error_code]
pub enum ErrorCode {
    #[msg("Deadline must be in the future")]
    InvalidDeadline,
    #[msg("Campaign is still active")]
    CampaignActive,
    #[msg("Campaign has ended")]
    CampaignEnded,
    #[msg("Goal not reached")]
    GoalNotReached,
    #[msg("Goal reached")]
    GoalReached,
    #[msg("Deadline not reached")]
    DeadlineNotReached,
    #[msg("Already claimed")]
    AlreadyClaimed,
    #[msg("Unauthorized")]
    Unauthorized,
    #[msg("No contribution found or already refunded")]
    NoContributionOrAlreadyRefunded,
    #[msg("Mathematical operation generated an overflow")]
    MathOverflow,
}

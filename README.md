# Solana Crowdfunding DApp

A decentralized crowdfunding platform built on the Solana blockchain. Users can create funding campaigns with specific funding goals and deadlines, contribute SOL to active campaigns, withdraw funds if the campaign succeeds, or automatically claim refunds if the campaign fails to reach its goal in time.

## Project Structure

This repository is organized into a full-stack monorepo featuring:

- **`/contract`**: The Solana smart contract (program) built using the Anchor framework in Rust.
- **`/frontend`**: The web application built with Next.js, React, Tailwind CSS, and Redux Toolkit for state management.

## Core Features

- **Decentralized State**: No backend servers involved; all campaign data is tracked purely through Solana PDA accounts.
- **Create Campaign**: Authorize an initializing transaction determining the exact lamport goal and expiration timestamps.
- **Escrow Vaulting**: Funds are securely locked inside the designated PDA vault without any manual custodian interference.
- **Fail-Safe Refunds**: In case a goal expires unmet, backers are entirely guaranteed their initial contribution return.
- **Scaleable Architecture**: The Client employs an advanced Redux global state wrapper specifically engineered to ignore redundant serialization checks—meaning complex `BigNumber` structures and base58 public keys can traverse your React graph natively.

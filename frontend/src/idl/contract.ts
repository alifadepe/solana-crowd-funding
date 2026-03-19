/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/contract.json`.
 */
export type Contract = {
  "address": "CXueNRniULH59ViMwGnw8XFy38uZf4X2wRCpjaeR2Pcb",
  "metadata": {
    "name": "contract",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Created with Anchor"
  },
  "docs": [
    "The core module for the Solana Crowdfunding Platform."
  ],
  "instructions": [
    {
      "name": "contribute",
      "docs": [
        "Contributes lamports to a specific campaign.",
        "",
        "Funds are securely locked in a PDA vault until the deadline.",
        "",
        "# Arguments",
        "* `ctx` - The execution context.",
        "* `amount` - The amount of lamports to contribute."
      ],
      "discriminator": [
        82,
        33,
        68,
        131,
        32,
        0,
        205,
        95
      ],
      "accounts": [
        {
          "name": "campaign",
          "docs": [
            "The active campaign being funded."
          ],
          "writable": true
        },
        {
          "name": "contribution",
          "docs": [
            "The PDA tracking how much this specific donor has contributed."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  116,
                  114,
                  105,
                  98,
                  117,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "campaign"
              },
              {
                "kind": "account",
                "path": "donor"
              }
            ]
          }
        },
        {
          "name": "vault",
          "docs": [
            "The secure vault PDA holding all the deposited SOL."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "campaign"
              }
            ]
          }
        },
        {
          "name": "donor",
          "docs": [
            "The wallet contributing the un-escrowed funds."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "createCampaign",
      "docs": [
        "Initializes a new crowdfunding campaign.",
        "",
        "# Arguments",
        "* `ctx` - The execution context containing the accounts.",
        "* `goal` - The funding goal in lamports.",
        "* `deadline` - The Unix timestamp when the campaign ends."
      ],
      "discriminator": [
        111,
        131,
        187,
        98,
        160,
        193,
        114,
        244
      ],
      "accounts": [
        {
          "name": "campaign",
          "docs": [
            "The campaign PDA instance to store settings."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "creator",
          "docs": [
            "The wallet initializing and owning the campaign."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "systemProgram",
          "docs": [
            "Solana native system program required for account initialization."
          ],
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "goal",
          "type": "u64"
        },
        {
          "name": "deadline",
          "type": "i64"
        }
      ]
    },
    {
      "name": "refund",
      "docs": [
        "Refunds a donor their contribution if the campaign failed.",
        "",
        "This instruction will only succeed if the deadline has passed and the funding goal was NOT met."
      ],
      "discriminator": [
        2,
        96,
        183,
        251,
        63,
        208,
        46,
        46
      ],
      "accounts": [
        {
          "name": "campaign",
          "docs": [
            "The failed campaign being refunded from."
          ]
        },
        {
          "name": "contribution",
          "docs": [
            "The contribution record to check and zero-out."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  116,
                  114,
                  105,
                  98,
                  117,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "campaign"
              },
              {
                "kind": "account",
                "path": "donor"
              }
            ]
          }
        },
        {
          "name": "vault",
          "docs": [
            "The vault PDA currently escrowing the funds."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "campaign"
              }
            ]
          }
        },
        {
          "name": "donor",
          "docs": [
            "The wallet receiving the SOL return."
          ],
          "writable": true,
          "signer": true,
          "relations": [
            "contribution"
          ]
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "withdraw",
      "docs": [
        "Withdraws all funds from the campaign to the creator.",
        "",
        "This instruction will only succeed if the deadline has passed and the funding goal was met."
      ],
      "discriminator": [
        183,
        18,
        70,
        156,
        148,
        109,
        161,
        34
      ],
      "accounts": [
        {
          "name": "campaign",
          "docs": [
            "The successful campaign being withdrawn from."
          ],
          "writable": true
        },
        {
          "name": "vault",
          "docs": [
            "The vault PDA containing the SOL."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "campaign"
              }
            ]
          }
        },
        {
          "name": "creator",
          "docs": [
            "The auth signature of the campaign creator."
          ],
          "writable": true,
          "signer": true,
          "relations": [
            "campaign"
          ]
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    }
  ],
  "accounts": [
    {
      "name": "campaign",
      "discriminator": [
        50,
        40,
        49,
        11,
        157,
        220,
        229,
        192
      ]
    },
    {
      "name": "contribution",
      "discriminator": [
        182,
        187,
        14,
        111,
        72,
        167,
        242,
        212
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidDeadline",
      "msg": "Deadline must be in the future"
    },
    {
      "code": 6001,
      "name": "campaignActive",
      "msg": "Campaign is still active"
    },
    {
      "code": 6002,
      "name": "campaignEnded",
      "msg": "Campaign has ended"
    },
    {
      "code": 6003,
      "name": "goalNotReached",
      "msg": "Goal not reached"
    },
    {
      "code": 6004,
      "name": "goalReached",
      "msg": "Goal reached"
    },
    {
      "code": 6005,
      "name": "deadlineNotReached",
      "msg": "Deadline not reached"
    },
    {
      "code": 6006,
      "name": "alreadyClaimed",
      "msg": "Already claimed"
    },
    {
      "code": 6007,
      "name": "unauthorized",
      "msg": "unauthorized"
    },
    {
      "code": 6008,
      "name": "noContributionOrAlreadyRefunded",
      "msg": "No contribution found or already refunded"
    },
    {
      "code": 6009,
      "name": "mathOverflow",
      "msg": "Mathematical operation generated an overflow"
    }
  ],
  "types": [
    {
      "name": "campaign",
      "docs": [
        "Core data struct tracking the lifecycle of a single Crowdfunding campaign."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "creator",
            "docs": [
              "Public key of the wallet that created the campaign."
            ],
            "type": "pubkey"
          },
          {
            "name": "goal",
            "docs": [
              "Targeted funding amount in lamports."
            ],
            "type": "u64"
          },
          {
            "name": "raised",
            "docs": [
              "Total lamports currently deposited."
            ],
            "type": "u64"
          },
          {
            "name": "deadline",
            "docs": [
              "Timestamp boundary where contributions halt and withdrawals/refunds unlock."
            ],
            "type": "i64"
          },
          {
            "name": "claimed",
            "docs": [
              "Flag indicating if the creator has successfully withdrawn the vault."
            ],
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "contribution",
      "docs": [
        "Personal data struct linking a single donor to backings for a Campaign."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "donor",
            "docs": [
              "Public key of the contributing wallet."
            ],
            "type": "pubkey"
          },
          {
            "name": "amount",
            "docs": [
              "Total amount in lamports contributed by the donor so far."
            ],
            "type": "u64"
          }
        ]
      }
    }
  ]
};

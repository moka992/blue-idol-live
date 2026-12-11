/* Body sprites use the shared 887 × 1774 stage space. Head layers retain their 704 × 1408 source positions. */
const rigAssets = {
  "outfits": {
    "white": {
      "arms": {
        "left": {
          "root": [
            263,
            582
          ],
          "elbow": [
            218,
            672
          ],
          "wrist": [
            142,
            817
          ],
          "cuff": {
            "src": "white-left-cuff",
            "at": [
              85,
              762
            ]
          },
          "hand": {
            "src": "white-left-hand",
            "at": [
              26,
              829
            ]
          },
          "upper": {
            "src": "white-left-upper-arm",
            "pivot": [
              27.0,
              -1
            ]
          },
          "forearm": {
            "src": "white-left-forearm",
            "pivot": [
              27.0,
              18
            ]
          },
          "joint": {
            "src": "white-left-elbow",
            "pivot": [
              27,
              27
            ]
          }
        },
        "right": {
          "root": [
            625,
            582
          ],
          "elbow": [
            672,
            674
          ],
          "wrist": [
            752,
            816
          ],
          "cuff": {
            "src": "white-right-cuff",
            "at": [
              698,
              761
            ]
          },
          "hand": {
            "src": "white-right-hand",
            "at": [
              728,
              827
            ]
          },
          "upper": {
            "src": "white-right-upper-arm",
            "pivot": [
              42.0,
              -3
            ]
          },
          "forearm": {
            "src": "white-right-forearm",
            "pivot": [
              41.0,
              18
            ]
          },
          "joint": {
            "src": "white-right-elbow",
            "pivot": [
              27,
              27
            ]
          }
        }
      },
      "legs": {
        "left": {
          "leg": {
            "src": "white-left-stocking",
            "at": [
              289,
              1039
            ]
          },
          "boot": {
            "src": "white-left-boot",
            "at": [
              331,
              1518
            ]
          },
          "hip": [
            369,
            1035
          ],
          "ankle": [
            373,
            1520
          ]
        },
        "right": {
          "leg": {
            "src": "white-right-stocking",
            "at": [
              456,
              1035
            ]
          },
          "boot": {
            "src": "white-right-boot",
            "at": [
              449,
              1518
            ]
          },
          "hip": [
            511,
            1035
          ],
          "ankle": [
            507,
            1520
          ]
        }
      },
      "sleeves": {
        "left": {
          "src": "white-left-sleeve",
          "at": [
            186,
            350
          ]
        },
        "right": {
          "src": "white-right-sleeve",
          "at": [
            551,
            349
          ]
        }
      },
      "tails": {
        "left": {
          "src": "white-left-ribbon-tail",
          "at": [
            128,
            1003
          ]
        },
        "right": {
          "src": "white-right-ribbon-tail",
          "at": [
            592,
            1002
          ]
        }
      },
      "skirt": {
        "src": "white-skirt",
        "at": [
          119,
          642
        ]
      },
      "body": {
        "src": "white-bodice",
        "at": [
          287,
          306
        ]
      }
    },
    "night": {
      "arms": {
        "left": {
          "root": [
            266,
            564
          ],
          "elbow": [
            218,
            672
          ],
          "wrist": [
            142,
            817
          ],
          "cuff": {
            "src": "night-left-cuff",
            "at": [
              95,
              777
            ]
          },
          "hand": {
            "src": "night-left-hand",
            "at": [
              29,
              829
            ]
          },
          "upper": {
            "src": "night-left-upper-arm",
            "pivot": [
              32.0,
              11
            ]
          },
          "forearm": {
            "src": "night-left-forearm",
            "pivot": [
              30.0,
              18
            ]
          },
          "joint": {
            "src": "night-left-elbow",
            "pivot": [
              27,
              27
            ]
          }
        },
        "right": {
          "root": [
            623,
            565
          ],
          "elbow": [
            672,
            674
          ],
          "wrist": [
            752,
            816
          ],
          "cuff": {
            "src": "night-right-cuff",
            "at": [
              704,
              775
            ]
          },
          "hand": {
            "src": "night-right-hand",
            "at": [
              727,
              829
            ]
          },
          "upper": {
            "src": "night-right-upper-arm",
            "pivot": [
              44.0,
              9
            ]
          },
          "forearm": {
            "src": "night-right-forearm",
            "pivot": [
              42.0,
              18
            ]
          },
          "joint": {
            "src": "night-right-elbow",
            "pivot": [
              27,
              27
            ]
          }
        }
      },
      "legs": {
        "left": {
          "leg": {
            "src": "night-left-stocking",
            "at": [
              290,
              1039
            ]
          },
          "boot": {
            "src": "night-left-boot",
            "at": [
              341,
              1573
            ]
          },
          "hip": [
            369,
            1035
          ],
          "ankle": [
            373,
            1575
          ]
        },
        "right": {
          "leg": {
            "src": "night-right-stocking",
            "at": [
              453,
              1035
            ]
          },
          "boot": {
            "src": "night-right-boot",
            "at": [
              450,
              1573
            ]
          },
          "hip": [
            511,
            1035
          ],
          "ankle": [
            507,
            1575
          ]
        }
      },
      "sleeves": {
        "left": {
          "src": "night-left-sleeve",
          "at": [
            216,
            374
          ]
        },
        "right": {
          "src": "night-right-sleeve",
          "at": [
            538,
            373
          ]
        }
      },
      "tails": {
        "left": {
          "src": "night-left-ribbon-tail",
          "at": [
            122,
            999
          ]
        },
        "right": {
          "src": "night-right-ribbon-tail",
          "at": [
            585,
            998
          ]
        }
      },
      "skirt": {
        "src": "night-skirt",
        "at": [
          120,
          664
        ]
      },
      "body": {
        "src": "night-bodice",
        "at": [
          315,
          330
        ]
      }
    }
  },
  "props": {
    "open": {
      "left": {
        "src": "hand-open-left",
        "pivot": [
          59.61,
          134.02
        ],
        "scale": 0.361244019138756
      },
      "right": {
        "src": "hand-open-right",
        "pivot": [
          52.74,
          134.02
        ],
        "scale": 0.361244019138756
      }
    },
    "point": {
      "left": {
        "src": "hand-point-left",
        "pivot": [
          65.37,
          131.11
        ],
        "scale": 0.36724565756823824
      },
      "right": {
        "src": "hand-point-right",
        "pivot": [
          18.73,
          131.11
        ],
        "scale": 0.36724565756823824
      }
    },
    "heart": {
      "left": {
        "src": "hand-heart-left",
        "pivot": [
          37.74,
          115.16
        ],
        "scale": 0.3225806451612903
      },
      "right": {
        "src": "hand-heart-right",
        "pivot": [
          23.23,
          115.16
        ],
        "scale": 0.3225806451612903
      }
    },
    "grip": {
      "left": {
        "src": "hand-grip-left",
        "pivot": [
          26.32,
          110.87
        ],
        "scale": 0.3289817232375979,
        "contact": [
          -6.25,
          -58.89000000000001
        ]
      },
      "right": {
        "src": "hand-grip-right",
        "pivot": [
          36.52,
          110.87
        ],
        "scale": 0.3289817232375979,
        "contact": [
          6.25,
          -58.89000000000001
        ]
      }
    },
    "fingers": {
      "left": {
        "src": "hand-fingers-left",
        "pivot": [
          16.12,
          99.02
        ],
        "scale": 0.3289817232375979
      },
      "right": {
        "src": "hand-fingers-right",
        "pivot": [
          36.52,
          99.02
        ],
        "scale": 0.3289817232375979
      }
    }
  },
  "head": {
    "backHair": {
      "src": "layer-nunt2o",
      "at": [
        245,
        33
      ]
    },
    "whiteBand": {
      "src": "layer-pvizkc",
      "at": [
        206,
        7
      ]
    },
    "veils": [
      {
        "src": "veil-left",
        "at": [
          137,
          19
        ]
      },
      {
        "src": "veil-right",
        "at": [
          352,
          19
        ]
      }
    ],
    "fringe": {
      "src": "hair-fringe",
      "at": [
        278,
        35
      ]
    },
    "locks": [
      {
        "src": "hair-temple-left",
        "at": [
          245,
          70
        ]
      },
      {
        "src": "hair-temple-right",
        "at": [
          403,
          68
        ]
      }
    ],
    "skin": {
      "src": "layer-skin",
      "at": [
        269,
        61
      ]
    },
    "nightBand": {
      "src": "layer-night-band",
      "at": [
        283,
        26
      ]
    },
    "earrings": [
      {
        "src": "earring-0",
        "at": [
          283,
          201
        ],
        "pivot": [
          5,
          3
        ]
      },
      {
        "src": "earring-1",
        "at": [
          411,
          201
        ],
        "pivot": [
          6,
          3
        ]
      }
    ],
    "eyes": [
      {
        "center": [
          316,
          173
        ],
        "plate": {
          "src": "eyelid-0",
          "at": [
            -38.8155,
            -27.176000000000002
          ]
        },
        "mask": "sclera-0",
        "iris": {
          "src": "iris-0",
          "at": [
            304,
            160
          ],
          "pivot": [
            12,
            13
          ]
        },
        "brow": {
          "src": "brow-0",
          "at": [
            286,
            135
          ],
          "pivot": [
            30,
            4
          ]
        },
        "lids": {
          "blink": {
            "src": "eyelid-blink-0"
          },
          "laugh": {
            "src": "eyelid-laugh-0"
          },
          "wink": {
            "src": "eyelid-wink-0"
          }
        }
      },
      {
        "center": [
          390,
          173
        ],
        "plate": {
          "src": "eyelid-1",
          "at": [
            -33.0525,
            -27.176000000000002
          ]
        },
        "mask": "sclera-1",
        "iris": {
          "src": "iris-1",
          "at": [
            377,
            160
          ],
          "pivot": [
            13,
            13
          ]
        },
        "brow": {
          "src": "brow-1",
          "at": [
            371,
            134
          ],
          "pivot": [
            19,
            5
          ]
        },
        "lids": {
          "blink": {
            "src": "eyelid-blink-1"
          },
          "laugh": {
            "src": "eyelid-laugh-1"
          },
          "wink": {
            "src": "eyelid-wink-1"
          }
        }
      }
    ],
    "nose": {
      "src": "layer-nose",
      "at": [
        341,
        185
      ],
      "pivot": [
        12,
        9
      ]
    },
    "mouths": {
      "smile": {
        "src": "mouth-smile",
        "size": [
          26,
          5.15
        ]
      },
      "wink": {
        "src": "mouth-wink",
        "size": [
          26,
          5.15
        ]
      },
      "laugh": {
        "src": "mouth-laugh",
        "size": [
          34,
          17.1
        ]
      },
      "shy": {
        "src": "mouth-shy",
        "size": [
          15,
          6.0
        ]
      },
      "pout": {
        "src": "mouth-pout",
        "size": [
          19,
          4.7
        ]
      },
      "soft": {
        "src": "mouth-soft",
        "size": [
          22,
          4.9
        ]
      }
    },
    "cheeks": [
      {
        "src": "cheek-0",
        "at": [
          279,
          184
        ]
      },
      {
        "src": "cheek-1",
        "at": [
          385,
          184
        ]
      }
    ]
  },
  "microphone": {
    "src": "wireless-microphone",
    "scale": 0.29736842105263156,
    "pivot": [
      26.76315789473684,
      140.11999999999998
    ]
  }
};

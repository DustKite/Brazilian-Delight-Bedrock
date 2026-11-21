const cookingPotRecipes = [
    {
        "identifier": "braziliandelight:acai_cream",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:acai_berries"
            },
            {
                "item": "braziliandelight:acai_berries"
            },
            {
                "item": "braziliandelight:condensed_milk"
            },
            {
                "item": "braziliandelight:guarana_powder"
            }
        ],
        "result": {
            "item": "braziliandelight:acai_cream",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:acai_tea_with_guarana",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:acai_berries"
            },
            {
                "item": "braziliandelight:guarana_powder"
            },
            {
                "item": "minecraft:water_bucket"
            },
            {
                "item": "minecraft:sugar"
            }
        ],
        "result": {
            "item": "braziliandelight:acai_tea_with_guarana",
            "count": 2
        },
        "container": {
            "item": "minecraft:glass_bottle"
        }
    },
    {
        "identifier": "braziliandelight:angu",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "minecraft:water_bucket"
            },
            {
                "item": "braziliandelight:corn_flour"
            },
            {
                "item": "braziliandelight:corn_flour"
            },
            {
                "tag": "farmersdelight:is_salt"
            }
        ],
        "result": {
            "item": "braziliandelight:angu",
            "count": 2
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:brigadeiro_cream",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "minecraft:cocoa_beans"
            },
            {
                "item": "minecraft:cocoa_beans"
            },
            {
                "item": "braziliandelight:condensed_milk"
            },
            {
                "item": "braziliandelight:butter"
            }
        ],
        "result": {
            "item": "braziliandelight:brigadeiro_cream",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:buttered_corn",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:corn"
            },
            {
                "tag": "farmersdelight:is_butter"
            }
        ],
        "result": {
            "item": "braziliandelight:buttered_corn",
            "count": 1
        }
    },
    {
        "identifier": "braziliandelight:canjica_pot",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:white_kernels"
            },
            {
                "item": "braziliandelight:peanut"
            },
            {
                "item": "braziliandelight:coconut_milk"
            },
            {
                "item": "braziliandelight:coconut_slice"
            },
            {
                "item": "braziliandelight:condensed_milk"
            },
            {
                "item": "braziliandelight:cinnamon"
            }
        ],
        "result": {
            "item": "braziliandelight:canjica_pot",
            "count": 1
        },
        "container": {
            "item": "farmersdelight:cooking_pot"
        }
    },
    {
        "identifier": "braziliandelight:coconut_cream",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:coconut_slice"
            },
            {
                "item": "braziliandelight:coconut_slice"
            },
            {
                "item": "braziliandelight:coconut_milk"
            },
            {
                "item": "braziliandelight:condensed_milk"
            }
        ],
        "result": {
            "item": "braziliandelight:coconut_cream",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:condensed_milk",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            [
                {
                    "item": "minecraft:milk_bucket"
                },
                {
                    "tag": "farmersdelight:is_milk"
                },
                {
                    "item": "braziliandelight:coconut_milk"
                }
            ],
            {
                "item": "minecraft:sugar"
            }
        ],
        "result": {
            "item": "braziliandelight:condensed_milk",
            "count": 1
        }
    },
    {
        "identifier": "braziliandelight:cooked_black_beans",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:black_beans"
            },
            {
                "tag": "farmersdelight:is_garlic"
            }
        ],
        "result": {
            "item": "braziliandelight:cooked_black_beans",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:cooked_carioca_beans",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:carioca_beans"
            },
            {
                "tag": "farmersdelight:is_garlic"
            }
        ],
        "result": {
            "item": "braziliandelight:cooked_carioca_beans",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:corn_meal",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:corn_flour"
            },
            {
                "item": "braziliandelight:corn_flour"
            },
            {
                "tag": "farmersdelight:is_salt"
            },
            {
                "item": "braziliandelight:minas_cheese_slice"
            }
        ],
        "result": {
            "item": "braziliandelight:corn_meal",
            "count": 1
        }
    },
    {
        "identifier": "braziliandelight:corn_porridge",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:corn_flour"
            },
            {
                "item": "braziliandelight:corn_flour"
            },
            [
                {
                    "item": "minecraft:milk_bucket"
                },
                {
                    "tag": "farmersdelight:is_milk"
                },
                {
                    "item": "braziliandelight:coconut_milk"
                }
            ],
            {
                "tag": "farmersdelight:is_butter"
            },
            {
                "item": "braziliandelight:cinnamon"
            }
        ],
        "result": {
            "item": "braziliandelight:corn_porridge",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:couscous",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:corn_flour"
            },
            {
                "item": "braziliandelight:corn_flour"
            },
            {
                "tag": "farmersdelight:is_butter"
            }
        ],
        "result": {
            "item": "braziliandelight:couscous",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:feijoada_pot",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:black_beans"
            },
            {
                "tag": "farmersdelight:is_garlic_clove"
            },
            {
                "tag": "farmersdelight:is_garlic"
            },
            {
                "item": "braziliandelight:collard_greens"
            },
            {
                "item": "farmersdelight:bacon"
            },
            {
                "item": "farmersdelight:bacon"
            }
        ],
        "result": {
            "item": "braziliandelight:feijoada_pot",
            "count": 1
        },
        "container": {
            "item": "farmersdelight:cooking_pot"
        }
    },
    {
        "identifier": "braziliandelight:fish_moqueca_pot",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            [
                {
                    "item": "farmersdelight:cod_slice"
                },
                {
                    "item": "minecraft:cod"
                }
            ],
            {
                "tag": "farmersdelight:is_onion"
            },
            {
                "tag": "farmersdelight:is_tomato"
            },
            {
                "item": "braziliandelight:heavy_cream_bucket"
            },
            {
                "item": "braziliandelight:lemon"
            },
            {
                "item": "braziliandelight:coconut_milk"
            }
        ],
        "result": {
            "item": "braziliandelight:fish_moqueca_pot",
            "count": 1
        },
        "container": {
            "item": "farmersdelight:cooking_pot"
        }
    },
    {
        "identifier": "braziliandelight:fried_cassava_with_butter",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:cassava_root"
            },
            {
                "item": "braziliandelight:butter"
            }
        ],
        "result": {
            "item": "braziliandelight:fried_cassava_with_butter",
            "count": 1
        }
    },
    {
        "identifier": "braziliandelight:fried_fish_with_acai",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            [
                {
                    "item": "farmersdelight:cod_slice"
                },
                {
                    "item": "minecraft:cod"
                }
            ],
            {
                "item": "braziliandelight:cassava_flour"
            },
            {
                "item": "braziliandelight:butter"
            },
            {
                "item": "braziliandelight:acai_berries"
            }
        ],
        "result": {
            "item": "braziliandelight:fried_fish_with_acai",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:green_soup_pot",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:bean_pod"
            },
            [
                {
                    "item": "minecraft:cooked_porkchop"
                },
                {
                    "tag": "farmersdelight:is_cooked_porkchop"
                }
            ],
            {
                "tag": "farmersdelight:is_garlic"
            }
        ],
        "result": {
            "item": "braziliandelight:green_soup_pot",
            "count": 1
        },
        "container": {
            "item": "farmersdelight:cooking_pot"
        }
    },
    {
        "identifier": "braziliandelight:milk_caramel",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:condensed_milk"
            },
            {
                "item": "minecraft:sugar"
            },
            {
                "item": "minecraft:sugar"
            }
        ],
        "result": {
            "item": "braziliandelight:milk_caramel",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:pudding",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:condensed_milk"
            },
            {
                "item": "braziliandelight:condensed_milk"
            },
            {
                "item": "braziliandelight:heavy_cream_bucket"
            },
            {
                "item": "braziliandelight:heavy_cream_bucket"
            },
            {
                "item": "minecraft:sugar"
            },
            {
                "item": "minecraft:sugar"
            }
        ],
        "result": {
            "item": "braziliandelight:pudding",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:quindim",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "tag": "minecraft:egg"
            },
            {
                "item": "braziliandelight:coconut_milk"
            },
            {
                "item": "braziliandelight:coconut_slice"
            },
            {
                "item": "minecraft:sugar"
            }
        ],
        "result": {
            "item": "braziliandelight:quindim",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:salpicao",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            [
                {
                    "item": "minecraft:cooked_chicken"
                },
                {
                    "tag": "farmersdelight:is_cooked_chicken"
                }
            ],
            {
                "item": "minecraft:carrot"
            },
            {
                "item": "braziliandelight:kernels"
            },
            {
                "item": "braziliandelight:bean_pod"
            },
            {
                "item": "minecraft:apple"
            },
            {
                "item": "braziliandelight:heavy_cream_bucket"
            }
        ],
        "result": {
            "item": "braziliandelight:salpicao",
            "count": 1
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:stroganoff_pot",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            [
                {
                    "item": "minecraft:rabbit"
                },
                {
                    "item": "minecraft:mutton"
                },
                {
                    "item": "minecraft:beef"
                },
                {
                    "item": "minecraft:chicken"
                },
                {
                    "tag": "farmersdelight:is_raw_beef"
                },
                {
                    "tag": "farmersdelight:is_raw_chicken"
                },
                {
                    "tag": "farmersdelight:is_raw_mutton"
                }
            ],
            {
                "tag": "farmersdelight:is_garlic"
            },
            {
                "tag": "farmersdelight:is_onion"
            },
            {
                "tag": "farmersdelight:is_tomato"
            },
            {
                "item": "braziliandelight:heavy_cream_bucket"
            },
            {
                "item": "minecraft:brown_mushroom"
            }
        ],
        "result": {
            "item": "braziliandelight:stroganoff_pot",
            "count": 1
        },
        "container": {
            "item": "farmersdelight:cooking_pot"
        }
    },
    {
        "identifier": "braziliandelight:sweet_rice",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "tag": "farmersdelight:is_rice"
            },
            [
                {
                    "item": "minecraft:milk_bucket"
                },
                {
                    "tag": "farmersdelight:is_milk"
                },
                {
                    "item": "braziliandelight:coconut_milk"
                }
            ],
            {
                "item": "braziliandelight:condensed_milk"
            },
            {
                "item": "braziliandelight:cinnamon"
            }
        ],
        "result": {
            "item": "braziliandelight:sweet_rice",
            "count": 2
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:tropeiro_beans",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:carioca_beans"
            },
            {
                "item": "braziliandelight:carioca_beans"
            },
            {
                "item": "braziliandelight:cassava_flour"
            },
            {
                "item": "farmersdelight:bacon"
            },
            {
                "tag": "farmersdelight:is_garlic"
            },
            {
                "item": "braziliandelight:collard_greens"
            }
        ],
        "result": {
            "item": "braziliandelight:tropeiro_beans",
            "count": 2
        },
        "container": {
            "item": "minecraft:bowl"
        }
    },
    {
        "identifier": "braziliandelight:tucupi",
        "tags": [
            "cooking_pot"
        ],
        "priority": 0,
        "time": 200,
        "experience": 1.0,
        "ingredients": [
            {
                "item": "braziliandelight:cassava_root"
            },
            {
                "item": "braziliandelight:cassava_root"
            },
            {
                "item": "minecraft:water_bucket"
            },
            {
                "tag": "farmersdelight:is_salt"
            }
        ],
        "result": {
            "item": "braziliandelight:tucupi",
            "count": 3
        },
        "container": {
            "item": "minecraft:glass_bottle"
        }
    }
];
export { cookingPotRecipes };
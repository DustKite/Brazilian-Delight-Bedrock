var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};

import { BlockPermutation, PlayerBreakBlockAfterEvent, StartupEvent, system, world } from "@minecraft/server";
import { EventAPI } from "../../lib/EventAPI";
import { hasLimitedMaterials } from "../../lib/EntityUtil";
import { takeItem } from "../../lib/ItemUtil";

function getComponentParams(param) {
    const p = param?.params || {};
    let minLightLevel = 9;
    if (typeof p.min_light_level === "number") minLightLevel = p.min_light_level;
    else if (typeof p.min_light_level === "boolean") minLightLevel = p.min_light_level ? 9 : 0;

    return {
        isHanging: p.is_hanging ?? false,                                             // 是否为向下生长
        canHarvest: p.can_harvest ?? true,                                           // 是否为可采摘
        breakBottomOnTopBroken: p.break_bottom_on_top_broken ?? false,               // 是否为挖掉上面连带破坏下面
        loot: p.loot ? p.loot.replace("loot_tables/", "").replace(".json", "") : "", // 采摘战利品表
        resetGrowth: p.reset_growth ?? 2,                                            // 采摘后重置阶段
        growthChance: p.growth_chance ?? 0.25,                                        // 随机刻生长概率
        minLightLevel: minLightLevel                                                 // 最小生长亮度要求
    };
}

function getBlockLightLevel(block) {
    try {
        if (typeof block.getLightLevel === "function") return block.getLightLevel();
        if (typeof block.dimension.getLightLevel === "function") return block.dimension.getLightLevel(block.location);
    } catch (err) { }
    return 15;
}

function getCropParts(typeId) {
    if (!typeId || !typeId.startsWith("braziliandelight:")) return null;
    if (typeId.endsWith("_crop_bottom")) {
        return { isBottom: true, isTop: false, bottomId: typeId, topId: typeId.replace("_crop_bottom", "_crop_top") };
    }
    if (typeId.endsWith("_crop_top")) {
        return { isBottom: false, isTop: true, bottomId: typeId.replace("_crop_top", "_crop_bottom"), topId: typeId };
    }
    return null;
}

class DoubleCropComponent {
    constructor() {
        this.beforeOnPlayerPlace = this.beforeOnPlayerPlace.bind(this);
        this.onTick = this.onTick.bind(this);
        this.onRandomTick = this.onRandomTick.bind(this);
        this.onPlayerInteract = this.onPlayerInteract.bind(this);
    }

    beforeOnPlayerPlace(args) {
        const { face, permutationToPlace } = args;
        if (!face || !permutationToPlace) return;

        const faceStr = face.toString().toLowerCase();
        if (["north", "south", "east", "west"].includes(faceStr)) {
            if (permutationToPlace.getState("minecraft:cardinal_direction") !== undefined) {
                args.permutationToPlace = permutationToPlace.withState("minecraft:cardinal_direction", faceStr);
            }
        }
    }

    handlePartnerIntegrity(block, parts, config) {
        if (config.isHanging) {
            if (parts.isTop) {
                const hadBottom = Boolean(block.permutation.getState("braziliandelight:had_bottom"));
                const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);
                if (hadBottom || growth >= 1) {
                    const below = block.below();
                    if (!below || below.isAir || below.typeId !== parts.bottomId) {
                        block.setPermutation(
                            block.permutation
                                .withState("farmersdelight:growth", 0)
                                .withState("farmersdelight:budding", 0)
                                .withState("braziliandelight:had_bottom", false)
                        );
                        return false;
                    }
                }
            } else if (parts.isBottom) {
                const above = block.above();
                if (!above || above.isAir || above.typeId !== parts.topId) {
                    block.dimension.setBlockType(block.location, "minecraft:air");
                    return false;
                }
            }
        } else {
            if (parts.isBottom) {
                const hadTop = Boolean(block.permutation.getState("braziliandelight:had_top"));
                const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);
                if (hadTop || growth >= 1) {
                    const above = block.above();
                    if (!above || above.isAir || above.typeId !== parts.topId) {
                        if (config.breakBottomOnTopBroken || !config.canHarvest) {
                            const { x, y, z } = block.location;
                            block.dimension.runCommand(`setblock ${x} ${y} ${z} air destroy`);
                        } else {
                            block.setPermutation(
                                block.permutation
                                    .withState("farmersdelight:growth", 0)
                                    .withState("farmersdelight:budding", 0)
                                    .withState("braziliandelight:had_top", false)
                            );
                        }
                        return false;
                    }
                }
            } else if (parts.isTop) {
                const below = block.below();
                if (!below || below.isAir || below.typeId !== parts.bottomId) {
                    block.dimension.setBlockType(block.location, "minecraft:air");
                    return false;
                }
            }
        }
        return true;
    }

    onTick(args, param) {
        const block = args.block;
        const parts = getCropParts(block.typeId);
        if (!parts) return;

        const config = getComponentParams(param);
        if (!this.handlePartnerIntegrity(block, parts, config)) return;

        if (config.isHanging) {
            if (parts.isTop) {
                const hadBottom = Boolean(block.permutation.getState("braziliandelight:had_bottom"));
                if (hadBottom) {
                    const below = block.below();
                    if (below && below.typeId === parts.bottomId) {
                        const bottomGrowth = Number(below.permutation.getState("farmersdelight:growth") ?? 0);
                        const topGrowth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);
                        if (bottomGrowth >= 1 && topGrowth !== bottomGrowth) {
                            block.setPermutation(block.permutation.withState("farmersdelight:growth", bottomGrowth));
                        }
                    }
                }
            } else if (parts.isBottom) {
                const above = block.above();
                if (above && above.typeId === parts.topId) {
                    const bottomGrowth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);
                    const topGrowth = Number(above.permutation.getState("farmersdelight:growth") ?? 0);
                    if (bottomGrowth >= 1 && topGrowth !== bottomGrowth) {
                        above.setPermutation(above.permutation.withState("farmersdelight:growth", bottomGrowth));
                    }
                }
            }
        } else {
            if (parts.isBottom) {
                const hadTop = Boolean(block.permutation.getState("braziliandelight:had_top"));
                if (hadTop) {
                    const above = block.above();
                    if (above && above.typeId === parts.topId) {
                        const bottomGrowth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);
                        const topGrowth = Number(above.permutation.getState("farmersdelight:growth") ?? 0);
                        if (bottomGrowth >= 1 && topGrowth !== bottomGrowth) {
                            above.setPermutation(above.permutation.withState("farmersdelight:growth", bottomGrowth));
                        }
                    }
                }
            } else if (parts.isTop) {
                const below = block.below();
                if (below && below.typeId === parts.bottomId) {
                    const bottomGrowth = Number(below.permutation.getState("farmersdelight:growth") ?? 0);
                    const topGrowth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);
                    if (bottomGrowth >= 1 && topGrowth !== bottomGrowth) {
                        block.setPermutation(block.permutation.withState("farmersdelight:growth", bottomGrowth));
                    }
                }
            }
        }
    }

    onRandomTick(args, param) {
        const block = args.block;
        const parts = getCropParts(block.typeId);
        if (!parts) return;

        const config = getComponentParams(param);
        if (!this.handlePartnerIntegrity(block, parts, config)) return;
        if (config.minLightLevel > 0 && getBlockLightLevel(block) < config.minLightLevel) return;
        if (Math.random() > config.growthChance) return;

        if (config.isHanging) {
            if (parts.isTop) {
                const budding = Number(block.permutation.getState("farmersdelight:budding") ?? 0);
                const hadBottom = Boolean(block.permutation.getState("braziliandelight:had_bottom"));
                const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);

                if (!hadBottom && budding < 3) {
                    block.setPermutation(block.permutation.withState("farmersdelight:budding", budding + 1));
                    return;
                }
                if (!hadBottom && budding === 3) {
                    const below = block.below();
                    if (below && (below.isAir || below.typeId === "minecraft:air")) {
                        const direction = block.permutation.getState("minecraft:cardinal_direction");
                        const states = { "farmersdelight:growth": 1 };
                        if (direction !== undefined) states["minecraft:cardinal_direction"] = direction;

                        below.setPermutation(BlockPermutation.resolve(parts.bottomId, states));
                        block.setPermutation(
                            block.permutation
                                .withState("farmersdelight:growth", 1)
                                .withState("braziliandelight:had_bottom", true)
                        );
                    }
                    return;
                }
                if (hadBottom && growth >= 1 && growth < 4) {
                    const below = block.below();
                    if (below && below.typeId === parts.bottomId) {
                        block.setPermutation(block.permutation.withState("farmersdelight:growth", growth + 1));
                        below.setPermutation(below.permutation.withState("farmersdelight:growth", growth + 1));
                    }
                }
            } else if (parts.isBottom) {
                const above = block.above();
                if (above && above.typeId === parts.topId) {
                    const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 1);
                    if (growth < 4) {
                        block.setPermutation(block.permutation.withState("farmersdelight:growth", growth + 1));
                        above.setPermutation(above.permutation.withState("farmersdelight:growth", growth + 1));
                    }
                }
            }
        } else {
            if (parts.isBottom) {
                const budding = Number(block.permutation.getState("farmersdelight:budding") ?? 0);
                const hadTop = Boolean(block.permutation.getState("braziliandelight:had_top"));
                const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);

                if (!hadTop && budding < 3) {
                    block.setPermutation(block.permutation.withState("farmersdelight:budding", budding + 1));
                    return;
                }
                if (!hadTop && budding === 3) {
                    const above = block.above();
                    if (above && (above.isAir || above.typeId === "minecraft:air")) {
                        const direction = block.permutation.getState("minecraft:cardinal_direction");
                        const states = { "farmersdelight:growth": 1 };
                        if (direction !== undefined) states["minecraft:cardinal_direction"] = direction;

                        above.setPermutation(BlockPermutation.resolve(parts.topId, states));
                        block.setPermutation(
                            block.permutation
                                .withState("farmersdelight:growth", 1)
                                .withState("braziliandelight:had_top", true)
                        );
                    }
                    return;
                }
                if (hadTop && growth >= 1 && growth < 4) {
                    const above = block.above();
                    if (above && above.typeId === parts.topId) {
                        block.setPermutation(block.permutation.withState("farmersdelight:growth", growth + 1));
                        above.setPermutation(above.permutation.withState("farmersdelight:growth", growth + 1));
                    }
                }
            } else if (parts.isTop) {
                const below = block.below();
                if (below && below.typeId === parts.bottomId) {
                    const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 1);
                    if (growth < 4) {
                        block.setPermutation(block.permutation.withState("farmersdelight:growth", growth + 1));
                        below.setPermutation(below.permutation.withState("farmersdelight:growth", growth + 1));
                    }
                }
            }
        }
    }

    onPlayerInteract(args, param) {
        const { block, player } = args;
        if (!player) return;

        const parts = getCropParts(block.typeId);
        if (!parts) return;

        const config = getComponentParams(param);
        if (!this.handlePartnerIntegrity(block, parts, config)) return;

        const container = player.getComponent("inventory")?.container;
        const itemStack = container?.getItem(player.selectedSlotIndex);

        if (itemStack?.typeId === "minecraft:bone_meal") {
            if (config.isHanging) {
                if (parts.isTop) {
                    const budding = Number(block.permutation.getState("farmersdelight:budding") ?? 0);
                    const hadBottom = Boolean(block.permutation.getState("braziliandelight:had_bottom"));
                    const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);

                    if (!hadBottom && budding < 3) {
                        block.setPermutation(block.permutation.withState("farmersdelight:budding", budding + 1));
                        this.playBoneMealEffect(block, player, container);
                        return;
                    }
                    if (!hadBottom && budding === 3) {
                        const below = block.below();
                        if (below && (below.isAir || below.typeId === "minecraft:air")) {
                            const direction = block.permutation.getState("minecraft:cardinal_direction");
                            const states = { "farmersdelight:growth": 1 };
                            if (direction !== undefined) states["minecraft:cardinal_direction"] = direction;

                            below.setPermutation(BlockPermutation.resolve(parts.bottomId, states));
                            block.setPermutation(
                                block.permutation
                                    .withState("farmersdelight:growth", 1)
                                    .withState("braziliandelight:had_bottom", true)
                            );
                            this.playBoneMealEffect(block, player, container);
                        }
                        return;
                    }
                    if (hadBottom && growth < 4) {
                        const below = block.below();
                        block.setPermutation(block.permutation.withState("farmersdelight:growth", growth + 1));
                        if (below && below.typeId === parts.bottomId) {
                            below.setPermutation(below.permutation.withState("farmersdelight:growth", growth + 1));
                        }
                        this.playBoneMealEffect(block, player, container);
                        return;
                    }
                } else if (parts.isBottom) {
                    const above = block.above();
                    const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 1);
                    if (growth < 4) {
                        block.setPermutation(block.permutation.withState("farmersdelight:growth", growth + 1));
                        if (above && above.typeId === parts.topId) {
                            above.setPermutation(
                                above.permutation
                                    .withState("farmersdelight:growth", growth + 1)
                                    .withState("braziliandelight:had_bottom", true)
                            );
                        }
                        this.playBoneMealEffect(block, player, container);
                        return;
                    }
                }
            } else {
                if (parts.isBottom) {
                    const budding = Number(block.permutation.getState("farmersdelight:budding") ?? 0);
                    const hadTop = Boolean(block.permutation.getState("braziliandelight:had_top"));
                    const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);

                    if (!hadTop && budding < 3) {
                        block.setPermutation(block.permutation.withState("farmersdelight:budding", budding + 1));
                        this.playBoneMealEffect(block, player, container);
                        return;
                    }
                    if (!hadTop && budding === 3) {
                        const above = block.above();
                        if (above && (above.isAir || above.typeId === "minecraft:air")) {
                            const direction = block.permutation.getState("minecraft:cardinal_direction");
                            const states = { "farmersdelight:growth": 1 };
                            if (direction !== undefined) states["minecraft:cardinal_direction"] = direction;

                            above.setPermutation(BlockPermutation.resolve(parts.topId, states));
                            block.setPermutation(
                                block.permutation
                                    .withState("farmersdelight:growth", 1)
                                    .withState("braziliandelight:had_top", true)
                            );
                            this.playBoneMealEffect(block, player, container);
                        }
                        return;
                    }
                    if (hadTop && growth < 4) {
                        const above = block.above();
                        block.setPermutation(block.permutation.withState("farmersdelight:growth", growth + 1));
                        if (above && above.typeId === parts.topId) {
                            above.setPermutation(above.permutation.withState("farmersdelight:growth", growth + 1));
                        }
                        this.playBoneMealEffect(block, player, container);
                        return;
                    }
                } else if (parts.isTop) {
                    const below = block.below();
                    const currentGrowth = Number(block.permutation.getState("farmersdelight:growth") ?? 1);
                    if (currentGrowth < 4) {
                        block.setPermutation(block.permutation.withState("farmersdelight:growth", currentGrowth + 1));
                        if (below && below.typeId === parts.bottomId) {
                            below.setPermutation(
                                below.permutation
                                    .withState("farmersdelight:growth", currentGrowth + 1)
                                    .withState("braziliandelight:had_top", true)
                            );
                        }
                        this.playBoneMealEffect(block, player, container);
                        return;
                    }
                }
            }
            return;
        }

        if (!config.canHarvest) return;

        const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);
        if (growth >= 4) {
            let bottomBlock = null;
            let topBlock = null;

            if (parts.isBottom) {
                bottomBlock = block;
                topBlock = block.above();
            } else if (parts.isTop) {
                bottomBlock = block.below();
                topBlock = block;
            }

            if (bottomBlock && topBlock && topBlock.typeId === parts.topId && bottomBlock.typeId === parts.bottomId) {
                const { x, y, z } = block.location;
                const cropBase = parts.bottomId.replace("braziliandelight:", "").replace("_crop_bottom", "");
                const finalLoot = config.loot || `braziliandelight/crops/${cropBase}_riped`;

                block.dimension.runCommand(`loot spawn ${x} ${y} ${z} loot "${finalLoot}"`);
                player.playSound("block.sweet_berry_bush.pick", block.location);

                bottomBlock.setPermutation(bottomBlock.permutation.withState("farmersdelight:growth", config.resetGrowth));
                topBlock.setPermutation(topBlock.permutation.withState("farmersdelight:growth", config.resetGrowth));
            }
        }
    }

    playBoneMealEffect(block, player, container) {
        block.dimension.spawnParticle("minecraft:crop_growth_emitter", {
            x: block.location.x + 0.5,
            y: block.location.y + 0.5,
            z: block.location.z + 0.5
        });
        player.playSound("item.bone_meal.use", block.location);

        if (hasLimitedMaterials(player)) {
            takeItem(container, player.selectedSlotIndex, 1);
        }
    }
}

export class DoubleCropRegister {
    register(args) {
        args.blockComponentRegistry.registerCustomComponent("braziliandelight:double_crop", new DoubleCropComponent());
    }

    onPlayerBreakBlock(event) {
        const { block, brokenBlockPermutation, dimension } = event;
        if (!brokenBlockPermutation) return;
        const brokenId = brokenBlockPermutation.type.id;
        const parts = getCropParts(brokenId);
        if (!parts) return;

        const isCassava = brokenId.includes("cassava");
        const isAcai = brokenId.includes("acai");

        if (!isAcai) {
            if (parts.isTop) {
                const below = block.below(1);
                if (below && below.typeId === parts.bottomId) {
                    if (isCassava) {
                        const { x, y, z } = below.location;
                        dimension.runCommand(`setblock ${x} ${y} ${z} air destroy`);
                    } else {
                        below.setPermutation(
                            below.permutation
                                .withState("farmersdelight:growth", 0)
                                .withState("farmersdelight:budding", 0)
                                .withState("braziliandelight:had_top", false)
                        );
                    }
                }
            } else if (parts.isBottom) {
                const above = block.above(1);
                if (above && above.typeId === parts.topId) {
                    dimension.setBlockType(above.location, "minecraft:air");
                }
            }
        } else {
            if (parts.isBottom) {
                const above = block.above(1);
                if (above && above.typeId === parts.topId) {
                    above.setPermutation(
                        above.permutation
                            .withState("farmersdelight:growth", 0)
                            .withState("farmersdelight:budding", 0)
                            .withState("braziliandelight:had_bottom", false)
                    );
                }
            } else if (parts.isTop) {
                const below = block.below(1);
                if (below && below.typeId === parts.bottomId) {
                    dimension.setBlockType(below.location, "minecraft:air");
                }
            }
        }
    }
}

__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], DoubleCropRegister.prototype, "register", null);

__decorate([
    EventAPI.register(world.afterEvents.playerBreakBlock),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerBreakBlockAfterEvent]),
    __metadata("design:returntype", void 0)
], DoubleCropRegister.prototype, "onPlayerBreakBlock", null);
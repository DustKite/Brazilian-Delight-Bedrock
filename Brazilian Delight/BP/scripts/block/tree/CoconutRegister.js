var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};

import { BlockPermutation, Direction, EntityDamageCause, EntityDieAfterEvent, ItemUseBeforeEvent, PlayerInteractWithBlockBeforeEvent, ProjectileHitBlockAfterEvent, ProjectileHitEntityAfterEvent, StartupEvent, system, world } from "@minecraft/server";
import { ItemAPI } from "../../lib/ItemAPI";
import { EventAPI } from "../../lib/EventAPI";
import { hasLimitedMaterials } from "../../lib/EntityUtil";
import { takeItem } from "../../lib/ItemUtil";

const coconutHitTargets = new Map();
const coconutPlacedPlayers = new Map();

function isLeafBlock(block) {
    if (!block) return false;
    return block.hasTag("minecraft:leaves") || block.typeId.endsWith("_leaves") || block.typeId.includes("leaves");
}

function isSoftPlant(block) {
    if (!block) return false;
    const id = block.typeId;
    return id === "minecraft:short_grass" || id === "minecraft:tallgrass" || id === "minecraft:fern" || id === "minecraft:large_fern" || id === "minecraft:deadbush" || (id.includes("grass") && !id.includes("block")) || id.includes("fern") || id.includes("deadbush");
}

function isValidGroundBlock(block) {
    if (!block || block.isAir || block.isLiquid) return false;
    if (isLeafBlock(block)) return true;
    const id = block.typeId;
    if (id === "minecraft:vine" || id.includes("vine") || block.hasTag("minecraft:vine")) return false;
    if (id.includes("coconut") || block.hasTag("braziliandelight:coconut")) return false;
    if (block.hasTag("minecraft:crop") || block.hasTag("plant") || block.hasTag("farmersdelight:wild_crop") || block.hasTag("crop") || isSoftPlant(block)) return false;
    return !block.hasTag("fertilize_area") || block.hasTag("grass") || block.hasTag("dirt") || block.hasTag("minecraft:is_pickaxe_item_destructible");
}

function canCoconutFallThrough(block) {
    if (!block) return false;
    if (block.isAir || block.typeId === "minecraft:air") return true;
    if (isSoftPlant(block)) return true;
    if (block.typeId.includes("coconut") || block.hasTag("braziliandelight:coconut")) return true;
    return false;
}

function spawnFallingCoconut(block) {
    const dim = block.dimension;
    const typeId = block.typeId;
    const isGolden = typeId.includes("golden");
    const isGreen = typeId.includes("green");
    const direction = block.permutation.getState("minecraft:cardinal_direction") ?? "north";
    const loc = { x: block.location.x + 0.5, y: block.location.y, z: block.location.z + 0.5 };
    block.setType("minecraft:air");
    let entityId = "braziliandelight:falling_coconut";
    if (isGolden) {
        entityId = "braziliandelight:falling_golden_coconut";
    } else if (isGreen) {
        entityId = "braziliandelight:falling_green_coconut";
    }
    let entity;
    try {
        entity = dim.spawnEntity(entityId, loc);
    } catch (e) {
        entity = dim.spawnEntity("braziliandelight:falling_coconut", loc);
    }
    if (entity) {
        entity.setDynamicProperty("spawn_y", block.location.y);
        entity.setDynamicProperty("block_type", typeId);
        entity.setDynamicProperty("direction", direction);
        entity.setDynamicProperty("is_golden", isGolden);
        entity.setDynamicProperty("is_green", isGreen);
    }
}

function applyCoconutDamage(target, startY, currentY, dim, blockType) {
    const fallDistance = Math.max(0, startY - currentY);
    const effectiveDistance = Math.max(0, fallDistance - 1);
    const rawDamage = Math.min(20, effectiveDistance * 2);
    if (rawDamage <= 0) return;
    let finalDamage = rawDamage;
    const equippable = target.getComponent("minecraft:equippable") ?? target.getComponent("equippable");
    if (equippable) {
        const helmet = equippable.getEquipment("Head");
        if (helmet) {
            finalDamage = rawDamage * 0.75;
        }
    }
    try {
        const isPlayer = target.typeId === "minecraft:player";
        const nameTag = target.nameTag;
        if (isPlayer || (nameTag && nameTag.trim().length > 0)) {
            const victimName = isPlayer ? target.name : nameTag;
            coconutHitTargets.set(target.id, {
                isGolden: Boolean(blockType?.includes("golden")),
                name: victimName
            });
            system.runTimeout(() => {
                coconutHitTargets.delete(target.id);
            }, 10);
        }
    } catch (e) { }
    try {
        dim.runCommand("gamerule sendcommandfeedback false");
        dim.runCommand("gamerule showdeathmessages false");
    } catch (e) { }
    target.applyDamage(finalDamage, { cause: EntityDamageCause.fallingBlock });
    system.runTimeout(() => {
        try {
            dim.runCommand("gamerule showdeathmessages true");
            dim.runCommand("gamerule sendcommandfeedback true");
        } catch (e) { }
    }, 2);
}

function handleCoconutCheck(block) {
    const topBlock = block.above(1);
    const bottomBlock = block.below(1);
    const topIsLeaf = isLeafBlock(topBlock);
    const isUnder = Number(block.permutation.getState("braziliandelight:under") ?? 0) === 1;
    const isFallingState = block.permutation.getState("braziliandelight:falling") === true;

    if (isUnder) {
        if (isFallingState) {
            if (canCoconutFallThrough(bottomBlock)) {
                spawnFallingCoconut(block);
                return;
            } else {
                block.setPermutation(block.permutation.withState("braziliandelight:falling", false));
            }
        }
        if (!topIsLeaf) {
            if (canCoconutFallThrough(bottomBlock)) {
                spawnFallingCoconut(block);
                return;
            }
            if (!isValidGroundBlock(bottomBlock)) {
                ItemAPI.spawn(block, block.typeId, 1);
                block.setType("minecraft:air");
                return;
            }
        }
    } else {
        if (!isValidGroundBlock(bottomBlock)) {
            ItemAPI.spawn(block, block.typeId, 1);
            block.setType("minecraft:air");
            return;
        }
    }

    const targetState = topIsLeaf ? 1 : 0;
    const currentState = Number(block.permutation.getState("braziliandelight:under") ?? 0);
    if (currentState !== targetState) {
        block.setPermutation(block.permutation.withState("braziliandelight:under", targetState));
    }
}

function tryPlaceCoconut(player, hitBlock, face) {
    if (!player || !hitBlock) return false;
    if (hitBlock.typeId === "farmersdelight:cutting_board") return false;

    let underState = 0;
    let targetPos = null;

    if (face === Direction.Up) {
        if (!isValidGroundBlock(hitBlock)) return false;
        underState = 0;
        targetPos = hitBlock.above(1)?.location;
    } else if (face === Direction.Down) {
        if (!isLeafBlock(hitBlock)) return false;
        underState = 1;
        targetPos = hitBlock.below(1)?.location;
    } else {
        return false;
    }

    if (!targetPos) return false;
    const targetBlock = hitBlock.dimension.getBlock(targetPos);
    if (!targetBlock || (!targetBlock.isAir && !isSoftPlant(targetBlock))) return false;

    const rotation = player.getRotation();
    const yRot = ((rotation.y % 360) + 360) % 360;
    let cardinalDirection = "south";
    if (yRot >= 315 || yRot < 45) cardinalDirection = "south";
    else if (yRot >= 45 && yRot < 135) cardinalDirection = "west";
    else if (yRot >= 135 && yRot < 225) cardinalDirection = "north";
    else cardinalDirection = "east";

    system.run(() => {
        targetBlock.setPermutation(BlockPermutation.resolve("braziliandelight:coconut", {
            "minecraft:cardinal_direction": cardinalDirection,
            "braziliandelight:under": underState,
            "braziliandelight:falling": false
        }));
        hitBlock.dimension.playSound("dig.wood", targetPos);

        if (hasLimitedMaterials(player)) {
            const container = player.getComponent("inventory")?.container;
            if (container) {
                takeItem(container, player.selectedSlotIndex, 1);
            }
        }
    });

    return true;
}

class CoconutComponent {
    constructor() {
        this.beforeOnPlayerPlace = this.beforeOnPlayerPlace.bind(this);
        this.onTick = this.onTick.bind(this);
    }
    beforeOnPlayerPlace(args) {
        if (!args?.block || !args?.permutationToPlace) return;
        const topBlock = args.block.above(1);
        const bottomBlock = args.block.below(1);
        const topIsLeaf = isLeafBlock(topBlock);
        if (!topIsLeaf && !isValidGroundBlock(bottomBlock)) {
            args.cancel = true;
            return;
        }
        const targetState = topIsLeaf ? 1 : 0;
        args.permutationToPlace = args.permutationToPlace
            .withState("braziliandelight:under", targetState)
            .withState("braziliandelight:falling", false);
    }
    onTick(args) {
        if (args?.block) handleCoconutCheck(args.block);
    }
}

system.runInterval(() => {
    for (const dimensionName of ["overworld", "nether", "the_end"]) {
        const dim = world.getDimension(dimensionName);
        const fallingEntities = [
            ...dim.getEntities({ type: "braziliandelight:falling_coconut" }),
            ...dim.getEntities({ type: "braziliandelight:falling_golden_coconut" }),
            ...dim.getEntities({ type: "braziliandelight:falling_green_coconut" })
        ];
        for (const entity of fallingEntities) {
            if (!entity.isValid) continue;
            if (entity.getDynamicProperty("is_landing")) continue;

            const loc = entity.location;
            const startY = Number(entity.getDynamicProperty("spawn_y") ?? loc.y);
            const blockType = String(entity.getDynamicProperty("block_type") ?? "braziliandelight:coconut");
            const direction = String(entity.getDynamicProperty("direction") ?? "north");
            const isGolden = Boolean(entity.getDynamicProperty("is_golden") ?? false);
            const landSound = isGolden ? "place.iron" : "dig.wood";

            if (startY - loc.y >= 0.5) {
                const candidates = dim.getEntities({
                    location: loc,
                    maxDistance: 2.5,
                    excludeTypes: [
                        "braziliandelight:falling_coconut",
                        "braziliandelight:falling_golden_coconut",
                        "braziliandelight:falling_green_coconut",
                        "minecraft:item"
                    ]
                });

                const hitLivingTargets = candidates.filter(t => {
                    if (t.id === entity.id) return false;
                    const healthComp = t.getComponent("health") || t.getComponent("minecraft:health");
                    if (!healthComp) return false;

                    const targetLoc = t.location;
                    const dx = Math.abs(loc.x - targetLoc.x);
                    const dz = Math.abs(loc.z - targetLoc.z);
                    if (dx > 0.65 || dz > 0.65) return false;

                    const dy = loc.y - targetLoc.y;
                    return dy >= -0.2 && dy <= 2.3;
                });

                if (hitLivingTargets.length > 0) {
                    for (const target of hitLivingTargets) {
                        applyCoconutDamage(target, startY, loc.y, dim, blockType);
                    }
                    const hitBlock = dim.getBlock({ x: Math.floor(loc.x), y: Math.floor(loc.y), z: Math.floor(loc.z) });
                    entity.remove();
                    if (hitBlock) ItemAPI.spawn(hitBlock, blockType, 1);
                    dim.playSound(landSound, loc);
                    continue;
                }
            }

            let solidGroundY = -999;
            const blockX = Math.floor(loc.x);
            const blockZ = Math.floor(loc.z);
            for (let testY = Math.floor(loc.y); testY >= Math.floor(loc.y - 3); testY--) {
                const checkB = dim.getBlock({ x: blockX, y: testY, z: blockZ });
                if (checkB && !checkB.isAir && !checkB.isLiquid && !isSoftPlant(checkB)) {
                    solidGroundY = testY;
                    break;
                }
            }

            const surfaceY = solidGroundY !== -999 ? (solidGroundY + 1.0) : -999;
            const vel = typeof entity.getVelocity === "function" ? (entity.getVelocity() || { x: 0, y: -0.5, z: 0 }) : { x: 0, y: -0.5, z: 0 };
            const nextY = loc.y + (vel.y || -0.5);
            const willLandNextTick = surfaceY !== -999 && (nextY <= surfaceY + 0.15 || loc.y <= surfaceY + 0.3 || entity.isOnGround);

            if (willLandNextTick) {
                entity.setDynamicProperty("is_landing", true);
                try {
                    entity.teleport({ x: loc.x, y: surfaceY, z: loc.z });
                    entity.clearVelocity?.();
                } catch (e) { }

                system.runTimeout(() => {
                    try {
                        entity.remove();
                    } catch (e) { }

                    if (solidGroundY !== -999) {
                        const placePos = { x: blockX, y: solidGroundY + 1, z: blockZ };
                        const landingBlock = dim.getBlock(placePos);
                        const groundBlock = dim.getBlock({ x: blockX, y: solidGroundY, z: blockZ });
                        if (landingBlock && (landingBlock.isAir || landingBlock.isLiquid || isSoftPlant(landingBlock)) && isValidGroundBlock(groundBlock)) {
                            landingBlock.setPermutation(
                                BlockPermutation.resolve(blockType, {
                                    "minecraft:cardinal_direction": direction,
                                    "braziliandelight:under": 0,
                                    "braziliandelight:falling": false
                                })
                            );
                            dim.playSound(landSound, placePos);
                        } else if (landingBlock) {
                            ItemAPI.spawn(landingBlock, blockType, 1);
                            dim.playSound(landSound, placePos);
                        }
                    }
                }, 2);
                continue;
            }
        }
    }
}, 1);

export class CoconutRegister {
    register(args) {
        args.blockComponentRegistry.registerCustomComponent("braziliandelight:coconut", new CoconutComponent());
    }

    onPlayerInteractWithBlock(event) {
        const { player, block, blockFace, itemStack, isFirstEvent } = event;
        if (!player || !block || !isFirstEvent) return;
        if (itemStack?.typeId !== "braziliandelight:coconut") return;

        if (tryPlaceCoconut(player, block, blockFace)) {
            coconutPlacedPlayers.set(player.id, system.currentTick);
            event.cancel = true;
        }
    }

    onItemUse(event) {
        const { source: player, itemStack } = event;
        if (!player || !itemStack || itemStack.typeId !== "braziliandelight:coconut") return;

        if (coconutPlacedPlayers.get(player.id) === system.currentTick) {
            event.cancel = true;
            return;
        }

        const ray = player.getBlockFromViewDirection({ maxDistance: 5 });
        if (ray && ray.block) {
            if (tryPlaceCoconut(player, ray.block, ray.face)) {
                coconutPlacedPlayers.set(player.id, system.currentTick);
                event.cancel = true;
            }
        }
    }

    onProjectileHitBlock(event) {
        const { projectile, location, dimension } = event;
        if (!projectile || !projectile.typeId.includes("coconut")) return;
        const spawnPos = { x: Math.floor(location.x), y: Math.floor(location.y) + 0.5, z: Math.floor(location.z) };
        const targetBlock = dimension.getBlock(spawnPos);
        if (targetBlock) {
            ItemAPI.spawn(targetBlock, "braziliandelight:coconut_slice", 1);
        }
    }

    onProjectileHitEntity(event) {
        const { projectile, location, dimension } = event;
        if (!projectile || !projectile.typeId.includes("coconut")) return;
        const spawnPos = { x: Math.floor(location.x), y: Math.floor(location.y) + 0.5, z: Math.floor(location.z) };
        const targetBlock = dimension.getBlock(spawnPos);
        if (targetBlock) {
            ItemAPI.spawn(targetBlock, "braziliandelight:coconut_slice", 1);
        }
    }

    onEntityDie(event) {
        const deadEntity = event.deadEntity;
        if (!deadEntity) return;
        try {
            const entityId = deadEntity.id;
            if (!entityId) return;
            const hitInfo = coconutHitTargets.get(entityId);
            if (hitInfo) {
                coconutHitTargets.delete(entityId);
                const translationKey = hitInfo.isGolden
                    ? "death.braziliandelight.golden_coconut"
                    : "death.braziliandelight.coconut";
                world.sendMessage({
                    translate: translationKey,
                    with: [hitInfo.name]
                });
            }
        } catch (e) { }
    }
}

__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], CoconutRegister.prototype, "register", null);

__decorate([
    EventAPI.register(world.beforeEvents.playerInteractWithBlock),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerInteractWithBlockBeforeEvent]),
    __metadata("design:returntype", void 0)
], CoconutRegister.prototype, "onPlayerInteractWithBlock", null);

__decorate([
    EventAPI.register(world.beforeEvents.itemUse),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ItemUseBeforeEvent]),
    __metadata("design:returntype", void 0)
], CoconutRegister.prototype, "onItemUse", null);

__decorate([
    EventAPI.register(world.afterEvents.projectileHitBlock),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ProjectileHitBlockAfterEvent]),
    __metadata("design:returntype", void 0)
], CoconutRegister.prototype, "onProjectileHitBlock", null);

__decorate([
    EventAPI.register(world.afterEvents.projectileHitEntity),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ProjectileHitEntityAfterEvent]),
    __metadata("design:returntype", void 0)
], CoconutRegister.prototype, "onProjectileHitEntity", null);

__decorate([
    EventAPI.register(world.afterEvents.entityDie),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [EntityDieAfterEvent]),
    __metadata("design:returntype", void 0)
], CoconutRegister.prototype, "onEntityDie", null);
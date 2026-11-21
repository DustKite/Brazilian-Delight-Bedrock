var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};

import { BlockPermutation, ItemStack, PlayerInteractWithBlockBeforeEvent, PlayerInteractWithEntityBeforeEvent, StartupEvent, system, world } from "@minecraft/server";
import { EventAPI } from "../lib/EventAPI";
import { ItemAPI } from "../lib/ItemAPI";
import { hasLimitedMaterials } from "../lib/EntityUtil";
import { takeItem } from "../lib/ItemUtil";

const COOKING_POT_ID = "farmersdelight:cooking_pot";
const MILK_POT_ID = "braziliandelight:milk_pot";
const HEAVY_CREAM_POT_ID = "braziliandelight:heavy_cream_pot";

export const HEAT_SOURCES = new Set([
    "minecraft:fire",
    "minecraft:campfire",
    "minecraft:soul_fire",
    "minecraft:soul_campfire",
    "minecraft:flowing_lava",
    "minecraft:lava",
]);

export const HEAT_CONDUCTORS = new Set([
    "minecraft:hopper",
]);

export function isHeated(block) {
    const support = block.below();
    if (!support) return false;
    if (HEAT_SOURCES.has(support.typeId) || support.hasTag("farmersdelight:heat_source"))
        return true;
    if (HEAT_CONDUCTORS.has(support.typeId) || support.hasTag("farmersdelight:heat_conductors")) {
        const distal = support.below();
        if (distal && (HEAT_SOURCES.has(distal.typeId) || distal.hasTag("farmersdelight:heat_source")))
            return true;
    }
    return false;
}

function getPotEntity(block) {
    const pos = { x: block.location.x + 0.5, y: block.location.y, z: block.location.z + 0.5 };
    return block.dimension.getEntities({ location: pos, maxDistance: 0.8, type: COOKING_POT_ID })[0];
}

function restoreCookingPot(block) {
    const facing = block.permutation.getState("minecraft:cardinal_direction") ?? "north";
    block.setPermutation(BlockPermutation.resolve(COOKING_POT_ID, { "minecraft:cardinal_direction": facing }));
    system.runTimeout(() => {
        if (!block.isValid || block.typeId !== COOKING_POT_ID || getPotEntity(block)) return;
        const pos = { x: block.location.x + 0.5, y: block.location.y, z: block.location.z + 0.5 };
        const entity = block.dimension.spawnEntity(COOKING_POT_ID, pos);
        try {
            entity.setDynamicProperty("farmersdelight:storage_version", 1);
            entity.setDynamicProperty("farmersdelight:blockEntityDataLocation", pos);
        } catch (e) {
            try {
                entity.setDynamicProperties({ "farmersdelight:storage_version": 1, "farmersdelight:blockEntityDataLocation": pos });
            } catch (e2) { }
        }
        entity.nameTag = `tile.${COOKING_POT_ID}.name`;
    }, 2);
}

function fillCookingPot(player, block, bucketId) {
    if (block.typeId !== COOKING_POT_ID) return;

    const entity = getPotEntity(block);
    if (entity) {
        const container = entity.getComponent("inventory")?.container;
        if (container) {
            for (let i = 0; i <= 8; i++) {
                const stack = container.getItem(i);
                if (stack) {
                    block.dimension.spawnItem(stack, { x: block.location.x + 0.5, y: block.location.y + 0.5, z: block.location.z + 0.5 });
                }
                container.setItem(i, undefined);
            }
        }
        entity.remove();
    }

    const facing = block.permutation.getState("minecraft:cardinal_direction") ?? "north";
    if (bucketId === "minecraft:milk_bucket") {
        block.setPermutation(BlockPermutation.resolve(MILK_POT_ID, {
            "minecraft:cardinal_direction": facing,
            "braziliandelight:direction": 0
        }));
    } else if (bucketId === "braziliandelight:heavy_cream_bucket") {
        block.setPermutation(BlockPermutation.resolve(HEAVY_CREAM_POT_ID, {
            "minecraft:cardinal_direction": facing,
            "braziliandelight:stage": 0
        }));
    }

    block.dimension.playSound("bucket.empty_water", { x: block.location.x + 0.5, y: block.location.y + 0.5, z: block.location.z + 0.5 });

    const container = player.getComponent("inventory")?.container;
    if (container) {
        replaceBucketInHand(player, container, "minecraft:bucket");
    }
}

function hasItemTag(itemStack, tagName) {
    if (!itemStack) return false;
    try {
        if (typeof itemStack.hasTag === "function") {
            if (itemStack.hasTag(tagName)) return true;
            const shortTag = tagName.includes(":") ? tagName.split(":")[1] : tagName;
            if (itemStack.hasTag(shortTag)) return true;
        }
    } catch (err) { }
    return false;
}

function replaceBucketInHand(player, container, targetItemId) {
    if (!player || !container) return;
    const slot = player.selectedSlotIndex;
    const item = container.getItem(slot);
    if (!item) return;

    if (hasLimitedMaterials(player)) {
        if (item.amount > 1) {
            item.amount -= 1;
            container.setItem(slot, item);
            ItemAPI.spawn(player, targetItemId, 1);
        } else {
            container.setItem(slot, new ItemStack(targetItemId, 1));
        }
    } else {
        if (targetItemId !== "minecraft:bucket") {
            try {
                const leftover = container.addItem(new ItemStack(targetItemId, 1));
                if (leftover) {
                    ItemAPI.spawn(player, targetItemId, 1);
                }
            } catch (err) {
                ItemAPI.spawn(player, targetItemId, 1);
            }
        }
    }
}

class CookingPotComponent {
    constructor() {
        this.onPlayerInteract = this.onPlayerInteract.bind(this);
    }
    onPlayerInteract(args) {
        const { block, player } = args;
        if (!player) return;
        const typeId = block.typeId;
        const inventory = player.getComponent("inventory");
        const container = inventory?.container;
        const itemStack = container?.getItem(player.selectedSlotIndex);

        if (typeId === MILK_POT_ID) {
            const directionState = Number(block.permutation.getState("braziliandelight:direction") ?? 0);
            if (directionState === 4) {
                if (itemStack?.typeId === "minecraft:bucket") {
                    replaceBucketInHand(player, container, "braziliandelight:heavy_cream_bucket");
                    player.playSound("bucket.fill_water", block.location);
                    restoreCookingPot(block);
                }
                return;
            }
            if (directionState < 4) {
                if (!isHeated(block)) return;
                if (!itemStack) {
                    block.setPermutation(
                        block.permutation.withState("braziliandelight:direction", directionState + 1)
                    );
                    player.playSound("bucket.fill_water", block.location);
                }
                return;
            }
        }

        if (typeId === HEAVY_CREAM_POT_ID) {
            const stage = Number(block.permutation.getState("braziliandelight:stage") ?? 0);
            if (stage === 2) {
                if (!itemStack) {
                    ItemAPI.spawn(block, "braziliandelight:minas_cheese", 1);
                    player.playSound("block.sweet_berry_bush.pick", block.location);
                    restoreCookingPot(block);
                }
                return;
            }
            if (!isHeated(block)) return;
            if (stage === 0) {
                if (hasItemTag(itemStack, "farmersdelight:is_lemon") || hasItemTag(itemStack, "braziliandelight:is_lemon") || itemStack?.typeId?.includes("lemon")) {
                    if (hasLimitedMaterials(player)) {
                        takeItem(container, player.selectedSlotIndex, 1);
                    }
                    block.setPermutation(block.permutation.withState("braziliandelight:stage", 1));
                    player.playSound("use.cloth", block.location);
                }
                return;
            }
            if (stage === 1) {
                if (hasItemTag(itemStack, "farmersdelight:is_salt") || hasItemTag(itemStack, "braziliandelight:is_salt") || itemStack?.typeId?.includes("salt")) {
                    if (hasLimitedMaterials(player)) {
                        takeItem(container, player.selectedSlotIndex, 1);
                    }
                    block.setPermutation(block.permutation.withState("braziliandelight:stage", 2));
                    player.playSound("use.cloth", block.location);
                }
                return;
            }
        }
    }
}

export class CookingPotRegister {
    register(args) {
        args.blockComponentRegistry.registerCustomComponent("braziliandelight:cooking_pot", new CookingPotComponent());
    }

    onPlayerInteractWithBlock(event) {
        const bucket = event.itemStack?.typeId;
        if (event.block.typeId !== COOKING_POT_ID || (bucket !== "minecraft:milk_bucket" && bucket !== "braziliandelight:heavy_cream_bucket")) return;
        event.cancel = true;
        if (!event.isFirstEvent) return;

        const player = event.player;
        const block = event.block;
        system.run(() => fillCookingPot(player, block, bucket));
    }

    onPlayerInteractWithEntity(event) {
        const bucket = event.itemStack?.typeId;
        if (event.target.typeId !== COOKING_POT_ID || (bucket !== "minecraft:milk_bucket" && bucket !== "braziliandelight:heavy_cream_bucket")) return;
        event.cancel = true;

        const player = event.player;
        const location = event.target.location;
        const dimension = event.target.dimension;
        system.run(() => {
            const block = dimension.getBlock(location);
            if (block) fillCookingPot(player, block, bucket);
        });
    }
}

__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], CookingPotRegister.prototype, "register", null);

__decorate([
    EventAPI.register(world.beforeEvents.playerInteractWithBlock),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerInteractWithBlockBeforeEvent]),
    __metadata("design:returntype", void 0)
], CookingPotRegister.prototype, "onPlayerInteractWithBlock", null);

__decorate([
    EventAPI.register(world.beforeEvents.playerInteractWithEntity),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerInteractWithEntityBeforeEvent]),
    __metadata("design:returntype", void 0)
], CookingPotRegister.prototype, "onPlayerInteractWithEntity", null);
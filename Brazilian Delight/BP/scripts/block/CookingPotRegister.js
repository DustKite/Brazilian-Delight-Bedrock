var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BlockPermutation, ItemStack, PlayerInteractWithBlockBeforeEvent, StartupEvent, system, world } from "@minecraft/server";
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

function getPotCountInInventory(container) {
    if (!container) return 0;
    let count = 0;
    for (let i = 0; i < container.size; i++) {
        const item = container.getItem(i);
        if (item?.typeId === COOKING_POT_ID) {
            count += item.amount;
        }
    }
    return count;
}

function removeOnePotFromInventory(container) {
    if (!container) return;
    for (let i = 0; i < container.size; i++) {
        const item = container.getItem(i);
        if (item?.typeId === COOKING_POT_ID) {
            if (item.amount > 1) {
                item.amount -= 1;
                container.setItem(i, item);
            } else {
                container.setItem(i, undefined);
            }
            return;
        }
    }
}

function clearUnwantedPotDrops(dimension, location) {
    const clean = () => {
        try {
            const center = { x: location.x + 0.5, y: location.y + 0.5, z: location.z + 0.5 };
            const items = dimension.getEntities({
                location: center,
                maxDistance: 3.0,
                type: "minecraft:item"
            });
            for (const itemEntity of items) {
                const itemComp = itemEntity.getComponent("minecraft:item") || itemEntity.getComponent("item");
                const itemStack = itemComp?.itemStack;
                if (itemStack?.typeId === COOKING_POT_ID) {
                    itemEntity.remove();
                }
            }
        } catch (err) { }
    };
    system.run(clean);
    system.runTimeout(clean, 1);
    system.runTimeout(clean, 2);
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

function transformBlock(block, targetBlockId, extraStates = {}) {
    const direction = block.permutation.getState("minecraft:cardinal_direction");
    const states = { ...extraStates };
    if (direction !== undefined) {
        states["minecraft:cardinal_direction"] = direction;
    }
    block.setPermutation(BlockPermutation.resolve(targetBlockId, states));
    clearUnwantedPotDrops(block.dimension, block.location);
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
                    transformBlock(block, COOKING_POT_ID);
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
                    transformBlock(block, COOKING_POT_ID);
                }
                return;
            }
            if (!isHeated(block)) return;
            if (stage === 0) {
                if (hasItemTag(itemStack, "farmersdelight:is_lemon") || itemStack?.typeId?.includes("lemon")) {
                    if (hasLimitedMaterials(player)) {
                        takeItem(container, player.selectedSlotIndex, 1);
                    }
                    block.setPermutation(block.permutation.withState("braziliandelight:stage", 1));
                    player.playSound("use.cloth", block.location);
                }
                return;
            }
            if (stage === 1) {
                if (hasItemTag(itemStack, "farmersdelight:is_salt") || itemStack?.typeId?.includes("salt")) {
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
    onPlayerInteractWithCookingPot(event) {
        const { player, block, itemStack, isFirstEvent } = event;
        if (!player || !block) return;
        if (isFirstEvent === false) return;
        if (block.typeId !== COOKING_POT_ID) return;

        const inventory = player.getComponent("inventory");
        const container = inventory?.container;

        if (itemStack?.typeId === "minecraft:milk_bucket") {
            event.cancel = true;
            const initialPotCount = getPotCountInInventory(container);
            system.run(() => {
                replaceBucketInHand(player, container, "minecraft:bucket");
                transformBlock(block, MILK_POT_ID, { "braziliandelight:direction": 0 });
                player.playSound("bucket.empty_water", block.location);
                const checkAndRemoveSuckedPot = () => {
                    const currentPotCount = getPotCountInInventory(container);
                    if (currentPotCount > initialPotCount) {
                        removeOnePotFromInventory(container);
                    }
                };
                checkAndRemoveSuckedPot();
                system.runTimeout(checkAndRemoveSuckedPot, 1);
                system.runTimeout(checkAndRemoveSuckedPot, 2);
            });
            return;
        }

        if (itemStack?.typeId === "braziliandelight:heavy_cream_bucket") {
            event.cancel = true;
            const initialPotCount = getPotCountInInventory(container);
            system.run(() => {
                replaceBucketInHand(player, container, "minecraft:bucket");
                transformBlock(block, HEAVY_CREAM_POT_ID, { "braziliandelight:stage": 0 });
                player.playSound("bucket.empty_water", block.location);
                const checkAndRemoveSuckedPot = () => {
                    const currentPotCount = getPotCountInInventory(container);
                    if (currentPotCount > initialPotCount) {
                        removeOnePotFromInventory(container);
                    }
                };
                checkAndRemoveSuckedPot();
                system.runTimeout(checkAndRemoveSuckedPot, 1);
                system.runTimeout(checkAndRemoveSuckedPot, 2);
            });
            return;
        }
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
], CookingPotRegister.prototype, "onPlayerInteractWithCookingPot", null);
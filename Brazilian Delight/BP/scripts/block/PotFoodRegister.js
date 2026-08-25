var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { StartupEvent, system } from "@minecraft/server";
import { ItemAPI } from "../lib/ItemAPI";
import { EventAPI } from "../lib/EventAPI";
import { takeItem } from "../lib/ItemUtil";
import { hasLimitedMaterials } from "../lib/EntityUtil";
class PotFoodComponent {
    constructor() {
        this.onPlayerInteract = this.onPlayerInteract.bind(this);
    }
    onPlayerInteract(args) {
        const block = args.block;
        const player = args.player;
        const blockId = block.typeId;
        const parts = blockId.split(':');
        const namespace = parts[0];
        let blockName = parts[1];
        if (blockName.endsWith("_pot")) {
            blockName = blockName.replace("_pot", "");
        }
        const targetItemId = `${namespace}:plate_of_${blockName}`;
        const selectedSlotIndex = player.selectedSlotIndex;
        const container = player.getComponent('inventory')?.container;
        const item = container?.getItem(selectedSlotIndex);
        const state = block.permutation.getState('farmersdelight:food_block_stage');
        if (state == 4) {
            ItemAPI.spawn(block, "farmersdelight:cooking_pot", 1);
            block.dimension.setBlockType(block.location, "minecraft:air");
            player.playSound("break.iron", block.location);
            return;
        }
        if (state < 4) {
            if (!item || item.typeId !== "minecraft:bowl") {
                player.onScreenDisplay.setActionBar({ translate: "farmersdelight.blockfood.minecraft:bowl" });
                return;
            }
            if (!container) return;
            if (hasLimitedMaterials(player)) {
                takeItem(container, selectedSlotIndex, 1);
            }
            ItemAPI.spawn(block, targetItemId, 1);
            player.playSound("use.cloth", block.location);
            block.setPermutation(block.permutation.withState('farmersdelight:food_block_stage', state + 1));
        }
    }
}

export class PotFoodRegister {
    register(args) {
        args.blockComponentRegistry.registerCustomComponent('braziliandelight:pot_food', new PotFoodComponent());
    }
}

__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], PotFoodRegister.prototype, "register", null);
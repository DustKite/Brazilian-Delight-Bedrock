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

class PuddingComponent {
    constructor() {
        this.onPlayerInteract = this.onPlayerInteract.bind(this);
    }
    onPlayerInteract(args) {
        const { block, player } = args;
        const selectedSlotIndex = player.selectedSlotIndex;
        const container = player.getComponent('inventory')?.container;
        const item = container?.getItem(selectedSlotIndex);
        const state = block.permutation.getState('farmersdelight:food_block_stage');
        const hunger = player.getComponent('minecraft:player.hunger');
        const saturation = player.getComponent('minecraft:player.saturation');
        if (state < 4) {
            if (!item?.hasTag("farmersdelight:is_knife")) {
                player.playSound("random.eat", block.location);
                hunger.setCurrentValue(Math.min(hunger.currentValue + 2, hunger.effectiveMax));
                saturation.setCurrentValue(Math.min(saturation.currentValue + 2.4, saturation.effectiveMax));
            }
            if (item?.hasTag("farmersdelight:is_knife")) {
                ItemAPI.damage(player, selectedSlotIndex);
                player.playSound("use.cloth", block.location);
                ItemAPI.spawn(block, "braziliandelight:pudding_slice", 1);
            }
            block.setPermutation(block.permutation.withState('farmersdelight:food_block_stage', state + 1));
        }
        else {
            ItemAPI.spawn(block, "minecraft:bowl", 1);
            player.playSound("use.cloth", block.location);
            block.dimension.setBlockType(block.location, "minecraft:air");
        }
    }
}

export class PuddingRegister {
    register(args) {
        args.blockComponentRegistry.registerCustomComponent('braziliandelight:pudding', new PuddingComponent());
    }
}

__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], PuddingRegister.prototype, "register", null);
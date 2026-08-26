var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ItemStopUseAfterEvent, world } from "@minecraft/server";
import { EventAPI } from "../lib/EventAPI";

export class FoodRegister {
    eat(args) {
        const itemStack = args.itemStack;
        const player = args.source;
        const effects = player.getEffects();
        const useDuration = args.useDuration;
        if (itemStack && useDuration == 0) {
            switch (itemStack.typeId) {
                case "braziliandelight:guarana_fruit":
                    player.addEffect('speed', 100, { amplifier: 0 });
                    player.addEffect('haste', 100, { amplifier: 0 });
                    break;
                case "braziliandelight:cassava_root":
                case "braziliandelight:garlic_bulb":
                case "braziliandelight:garlic_clove":
                    player.addEffect('hunger', 100, { amplifier: 0 });
                    break;
                case "braziliandelight:coffee_beans":
                    player.addEffect('speed', 300, { amplifier: 0 });
                    break;
                case "braziliandelight:guarana_soda":
                    player.addEffect('speed', 600, { amplifier: 0 });
                    player.addEffect('haste', 600, { amplifier: 0 });
                    break;
                case "braziliandelight:coconut_sweet":
                    player.addEffect('resistance', 600, { amplifier: 0 });
                    break;
                case "braziliandelight:powdered_peanut_candy":
                    player.addEffect('strength', 600, { amplifier: 0 });
                    break;
                case "braziliandelight:roasted_garlic":
                case "braziliandelight:garlic_bread":
                    player.addEffect('speed', 600, { amplifier: 0 });
                    player.addEffect('regeneration', 600, { amplifier: 0 });
                    break;
                case "braziliandelight:guarana_powder":
                    player.addEffect('speed', 300, { amplifier: 0 });
                    player.addEffect('haste', 300, { amplifier: 0 });
                    break;
                case "braziliandelight:chimarrao":
                    player.addEffect('speed', 1200, { amplifier: 0 });
                    break;
                case "braziliandelight:lemon":
                case "braziliandelight:lemon_slice":
                    player.addEffect('nausea', 300, { amplifier: 0 });
                    break;
                case "braziliandelight:caipirinha":
                    player.addEffect('nausea', 300, { amplifier: 0 });
                    player.addEffect('speed', 1200, { amplifier: 0 });
                    break;
                case "braziliandelight:plate_of_feijoada":
                    player.addEffect('slowness', 300, { amplifier: 0 });
                    break;
                case "braziliandelight:guarana_juice":
                    player.addEffect('speed', 600, { amplifier: 0 });
                    player.addEffect('haste', 600, { amplifier: 0 });
                    break;
                case "braziliandelight:coconut_milk":
                    if (effects.length > 0) {
                        const randomIndex = Math.floor(Math.random() * effects.length);
                        const effectToRemove = effects[randomIndex];
                        player.removeEffect(effectToRemove.typeId);
                    }
                    break;
            }
        }
    }
}
__decorate([
    EventAPI.register(world.afterEvents.itemStopUse),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ItemStopUseAfterEvent]),
    __metadata("design:returntype", void 0)
], FoodRegister.prototype, "eat", null);

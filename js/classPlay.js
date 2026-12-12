import {calculateCharacterStats} from './statCalculator.js';
import {rageDetails,endRage} from './rage.js';
import {monkDetails} from './monk.js';
import {spellcastingDetails} from './spellcasting.js';
export {endRage} from './rage.js';

export function playState(character) {
    character.playState ??= {resources:{},currentHp:null,temporaryHp:0,activeFormId:null,companions:{},notes:''};
    character.playState.resources ??= {};
    character.playState.companions ??= {};
    return character.playState;
}
const resourceKey=(character,id)=>`${character.class?.id??'none'}:${id}`;
export function remainingResource(character,resource) {
    if (!Number.isFinite(resource.maximum)) return null;
    const value=character.playState?.resources?.[resourceKey(character,resource.id)];
    return Number.isFinite(value)?Math.max(0,Math.min(resource.maximum,value)):resource.maximum;
}
export function setResource(character,catalogs,id,value) {
    const resource=calculateCharacterStats(character,catalogs).resources.find(r=>r.id===id);
    if(!resource||!Number.isFinite(resource.maximum)||!Number.isFinite(value))return false;
    playState(character).resources[resourceKey(character,id)]=Math.max(0,Math.min(resource.maximum,value));
    return true;
}
// Called when the casting is completed. Actions, targets, components and elapsed
// fictional time are confirmed by the player; never consume both free use and slot.
export function castPreparedSpell(character,catalogs,id,mode='slot',target='') {
    const info=spellcastingDetails(character,catalogs),spell=info?.spells.find(s=>s.id===id);
    if(!spell||info.armorBlocked||!['slot','free','ritual'].includes(mode))return false;
    if(typeof target!=='string')return false;
    if(id===info.mark?.spellId&&(!target.trim()||info.concentration?.spellId===id))return false;
    let resourceId;
    if(mode==='ritual'){if(!spell.ritual)return false;}
    else if(mode==='free'){
        const rule=id===info.mark?.spellId?info.mark:info.freeCasts.find(r=>r.spellId===id);
        if(!rule)return false;resourceId=rule.freeResourceId;
    }
    else resourceId=`spell-slots-${spell.level}`;
    if(resourceId){
        const resource=calculateCharacterStats(character,catalogs).resources.find(r=>r.id===resourceId);
        if(!resource||(remainingResource(character,resource)??0)<1)return false;
        if(!setResource(character,catalogs,resourceId,remainingResource(character,resource)-1))return false;
    }
    const state=playState(character);
    if(spell.concentration)state.concentration={spellId:id,target:target.trim(),ownerClassId:character.class.id};
    else if(mode==='ritual'||spell.castingTime==='1 minuta')state.concentration=null;
    return true;
}
export function endConcentration(character){playState(character).concentration=null;}
const owns=(character,id)=>Object.values(character.abilities??{}).flat().some(a=>(typeof a==='string'?a:a.id)===id);
export function useLayOnHands(character,catalogs,amount,mode='other'){
    if(character.class?.id!=='paladin'||!owns(character,'paladin-nalozenie-rak')||!['self','other','poison'].includes(mode))return false;
    if(!Number.isInteger(amount)||amount<1||(mode==='poison'&&amount!==5))return false;
    const computed=calculateCharacterStats(character,catalogs),r=computed.resources.find(r=>r.id==='lay-on-hands');
    if(!r||(remainingResource(character,r)??0)<amount)return false;
    const state=playState(character);
    if(mode==='self'){
        if(!Number.isFinite(computed.stats.maxHp))return false;
        state.currentHp=Math.min(computed.stats.maxHp,(state.currentHp??computed.stats.maxHp)+amount);
    }
    return setResource(character,catalogs,r.id,remainingResource(character,r)-amount);
}
export function useDivineSense(character,catalogs){
    if(character.class?.id!=='paladin'||!owns(character,'paladin-boski-zmysl'))return false;
    const r=calculateCharacterStats(character,catalogs).resources.find(r=>r.id==='channel-divinity');
    if(!r||(remainingResource(character,r)??0)<1)return false;
    return setResource(character,catalogs,r.id,remainingResource(character,r)-1);
}
export function transferHuntersMark(character,catalogs,target){
    const info=spellcastingDetails(character,catalogs);
    if(!info?.mark||info.concentration?.spellId!==info.mark.spellId||typeof target!=='string'||!target.trim())return false;
    playState(character).concentration.target=target.trim();return true;
}
export function spendMonkKi(character,catalogs){
 if(!monkDetails(character,catalogs).martial)return false;
 const r=calculateCharacterStats(character,catalogs).resources.find(r=>r.id==='ki');
 if(!r||(remainingResource(character,r)??0)<1)return false;
 return setResource(character,catalogs,'ki',remainingResource(character,r)-1);
}
export function activateMonkElement(character,catalogs){
 const m=monkDetails(character,catalogs);if(!m.element||m.elementActive||!spendMonkKi(character,catalogs))return false;
 playState(character).activeMonkElementId=m.element.id;character.stats=calculateCharacterStats(character,catalogs).stats;return true;
}
export function recoverMonk(character,catalogs,die){
 const computed=calculateCharacterStats(character,catalogs);
 if(!computed.monk.martial||!Number.isInteger(die)||die<1||die>6)return false;
 const r=computed.resources.find(r=>r.id==='inner-recovery'),ki=computed.resources.find(r=>r.id==='ki');
 if(!r||!ki||(remainingResource(character,r)??0)<1)return false;
 setResource(character,catalogs,r.id,remainingResource(character,r)-1);setResource(character,catalogs,'ki',ki.maximum);
 const state=playState(character);state.currentHp=Math.min(computed.stats.maxHp,(state.currentHp??computed.stats.maxHp)+die+3);return true;
}
export function takeRest(character,catalogs,kind) {
    if(!['short','long'].includes(kind))return;
    for(const resource of calculateCharacterStats(character,catalogs).resources){
        const remaining=remainingResource(character,resource);
        if(remaining===null)continue;
        if(kind==='long'||resource.shortRestRecovery==='all'||resource.recharge==='short_rest')setResource(character,catalogs,resource.id,resource.maximum);
        else if(Number.isFinite(resource.shortRestRecovery))setResource(character,catalogs,resource.id,remaining+resource.shortRestRecovery);
    }
    // HP, duration, concentration and companion recovery need the game master's
    // ruling. A rest button only applies explicitly specified resource recovery.
}
export function grantTemporaryHp(character,value,source='other'){
    const s=playState(character);
    if(Number.isFinite(value)&&value>(s.temporaryHp??0)){s.temporaryHp=value;s.temporaryHpSource=source;}
}
export function startRage(character,catalogs){
 const r=rageDetails(character,catalogs);if(!r.rule||r.heavy||r.active)return false;
 const resource=calculateCharacterStats(character,catalogs).resources.find(x=>x.id===r.rule.resourceId);
 if(!resource||(remainingResource(character,resource)??0)<1)return false;
 setResource(character,catalogs,resource.id,remainingResource(character,resource)-1);
 playState(character).rageActive=true;return true;
}
export function recordRageAttack(character,catalogs){
 const r=rageDetails(character,catalogs);if(!r.active)return false;
 if(r.temporaryHp)grantTemporaryHp(character,r.temporaryHp,'rage');return true;
}
export function activateForm(character,catalogs,id){
    if(!id){playState(character).activeFormId=null;return true;}
    const computed=calculateCharacterStats(character,catalogs),form=computed.forms.find(f=>f.id===id);
    if(!form)return false;
    const resource=computed.resources.find(r=>r.id===form.formResource);
    if(!resource||(remainingResource(character,resource)??0)<1)return false;
    setResource(character,catalogs,resource.id,remainingResource(character,resource)-1);
    playState(character).activeFormId=id;
    const ids=new Set(Object.values(character.abilities??{}).flat().map(a=>a.id));
    const temp=form.formStats?.armorClass!=null?Math.max(form.formTemporaryHp??0,...catalogs.abilities.filter(a=>ids.has(a.id)&&a.role!=='form').map(a=>a.formTemporaryHp??0)):form.formTemporaryHp??0;
    grantTemporaryHp(character,temp);
    return true;
}

export function convertSorcery(character,catalogs,level,direction){
    if(character.class?.id!=='sorcerer'||![1,2].includes(level))return false;
    const rr=calculateCharacterStats(character,catalogs).resources;
    const points=rr.find(r=>r.id==='sorcery-points'),slot=rr.find(r=>r.id==='spell-slots-'+level);
    if(!points||!slot)return false;
    const p=remainingResource(character,points),s=remainingResource(character,slot);
    if(direction==='to-points'){
        if(s<1||p+level>points.maximum)return false;
        setResource(character,catalogs,slot.id,s-1);setResource(character,catalogs,points.id,p+level);return true;
    }
    if(direction==='to-slot'){
        const cost=level===1?2:3;
        // Overflow spell slots were explicitly left open in the source report.
        if(p<cost||s>=slot.maximum)return false;
        setResource(character,catalogs,points.id,p-cost);setResource(character,catalogs,slot.id,s+1);return true;
    }
    return false;
}

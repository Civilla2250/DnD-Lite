// Line drawings used when a catalog has no portrait.
const symbols = {
 human:'M7 16 6 6l6 5 4-8 4 8 6-5-1 10zM8 20h16M9 24h14M16 13v1',
 elf:'M6 27 24 6M8 23C1 12 16 6 27 4c-2 12-6 25-19 19ZM13 20v-7m4 3h7',
 dwarf:'M4 13Q5 3 16 3t12 10l-5 3-4-1-3 6-3-6-4 1zM7 19l3 6 6 4 6-4 3-6m-13 1 4 5 4-5M16 4v7',
 tiefling:'M13 14Q1 14 5 3q2 6 9 5h4q7 1 9-5 4 11-8 11M7 16l2 7 7 6 7-6 2-7m-14 2 3 2m7-2-3 2',
 halfling:'M16 27Q16 18 7 17C0 16 3 6 9 10 5 1 16 2 16 10c0-8 11-9 7 0 6-4 9 6 2 7-9 1-9 10-9 10Zm0-10-6-4m6 4 6-4m-6 4V9',
 gnome:'M4 21q12-5 14-18l7 17M3 22q12-6 26 0M9 24q7 9 14 0M7 4v6M4 7h6',
 dragonborn:'M6 28q6-11 13-9l6 2 4-5-8-7 1-6-9 5-9-3 4 7-5 4 6 3M17 12l3 1M9 28q6-6 12-4',
 aasimar:'M16 26C3 23 5 13 3 6q12 4 13 12Q17 10 29 6q-2 17-13 20ZM16 18v10M7 14l5 4m13-4-5 4M12 5h8',
 orc:'M6 10l3 11 7 6 7-6 3-11-10-6zM9 13l4 2m10-2-4 2M4 18l3 8 5-1M28 18l-3 8-5-1M14 21h4',
 goliath:'M2 25 14 4l6 12 4-6 7 15ZM9 13l5 3 3-5m-2 14 5-9',
 fighter:'M5 5l4 1 15 16-2 2L6 9zM18 25l7-7m-2 5 5 5M18 12l6-6 4-1-1 4-6 6M12 18l-7 9m2-9 7 7',
 wizard:'M4 28 20 12m-5 5 3 3M22 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM7 5v8M3 9h8m14 11v8m-4-4h8',
 rogue:'M5 27l6-6m-5-4 9 9M9 20 24 5l5-2-2 6-15 14M16 17l6-6',
 bard:'M10 22V8l16-4v15M10 13l16-4M10 22a4 3 0 1 1-8 1 4 3 0 0 1 8-1m16-3a4 3 0 1 1-8 1 4 3 0 0 1 8-1',
 cleric:'M16 3v5m0 16v5M3 16h5m16 0h5M7 7l4 4m10 10 4 4M7 25l4-4M21 11l4-4M16 10a6 6 0 1 1 0 12 6 6 0 1 1 0-12Z',
 paladin:'M16 3 27 7v9q0 8-11 13Q5 24 5 16V7ZM16 9v13m-5-9h10',
 ranger:'M5 27 26 6m-7 0h7v7M4 6q22 0 22 22ZM4 6l22 22',
 sorcerer:'M15 29Q0 24 11 11l1 7Q20 11 16 3q22 20-1 26Zm0 0q-5-4 2-10 5 6-2 10',
 warlock:'M2 16q14-18 28 0-14 18-28 0Zm9 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0M16 3v3m0 20v3',
 monk:'M16 27Q7 17 16 3q9 14 0 24ZM12 13 3 9q0 17 13 18 13-1 13-18l-9 4',
 book:'M16 9Q9 4 3 6v18q6-2 13 2 7-4 13-2V6Q23 4 16 9v17M7 11l5 1m8 0 5-1',
 star:'M16 2l3 10 10 4-10 4-3 10-3-10-10-4 10-4zM5 5l3 3m16 16 3 3M5 27l3-3M24 8l3-3'
};
const aliases={'half-elf':'elf','half-orc':'orc',druid:'elf',barbarian:'fighter',gunslinger:'star',artificer:'cleric'};
export function emblem(item) {
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
 icon.setAttribute('viewBox','0 0 32 32');
 icon.setAttribute('aria-hidden','true');
 icon.setAttribute('class','emblem');
 const p=document.createElementNS(icon.namespaceURI,'path');
 p.setAttribute('d',symbols[aliases[item.id]??item.id]??(item.adventureKit?symbols.paladin:item.originPerkId?symbols.book:symbols.star));
 icon.append(p);
 return icon;
}

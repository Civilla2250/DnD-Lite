import {openSlot,remember} from './library.js';
import {chosenBonus,bonusOptions} from './background.js';
import {reconcileCharacter, selectionProblem, contentStatus, statusLabel} from "./catalogState.js";
import {createArtwork} from "./artwork.js";
import {getStepIssues as sharedStepIssues, validateCompletion as sharedCompletion} from "./completion.js";
import {generateCharacterPdf, pdfFilename, downloadPdfBlob, detailLines as itemDetailLines} from "./pdfExport.js";
import {character, createCharacter} from "./character.js";
import {ABILITY_CATEGORIES} from "./abilities.js";
import {applyChoiceSelection, getChoiceOptions} from "./choiceEngine.js";
import {calculateCharacterStats} from "./statCalculator.js";
import {renderClassPlay} from "./classPlayView.js";
import {validateCatalogs} from "./dataValidator.js";
import {readCatalogs} from "./dataLoader.js";
import {DEFAULT_STORAGE_KEY, loadCharacter, parseCharacterFile, saveCharacter, serializeCharacter} from "./storage.js";

const navigation = document.getElementById("creator-navigation");
const mobileStepSelect = document.getElementById("mobile-step-select");
const title = document.getElementById("section-title");
const description = document.getElementById("section-description");
const intro = document.getElementById("step-intro");
const explanation = document.getElementById("step-explanation");
const infoToggle = document.getElementById("info-toggle");
const optionsContainer = document.getElementById("options-container");
const selectionPreview = document.getElementById("selection-preview");
const stepMessage = document.getElementById("step-message");
const previousButton = document.getElementById("previous-button");
const nextButton = document.getElementById("next-button");
const progress = document.getElementById("step-progress");
const progressText = document.getElementById("step-progress-text");
const saveStatus = document.getElementById("save-status");
const alertBox = document.getElementById("app-alert");
const summaryPanel = document.getElementById("summary-panel");
const importFile = document.getElementById("import-file");

let manifest = null;
let catalogs = {};
let config = null;
let tutorials = new Map();
let currentStepIndex = 0;
let storageKey = DEFAULT_STORAGE_KEY;
let preview = null;
let currentStats = null;
let saveTimer = null;
let saveBlocked = false;
let previewTrigger = null;

async function fetchJson(path) {
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error(`Nie udało się wczytać ${path} (${response.status}).`);
    }
    return response.json();
}

async function loadData() {
    ({manifest, catalogs, config} = await readCatalogs("./data/manifest.json"));
    tutorials = new Map((catalogs.tutorials ?? []).map(tutorial => [tutorial.id, tutorial]));

    const validation = validateCatalogs({...catalogs, config});
    if (!validation.valid) {
        const details = validation.issues.slice(0, 6).map(issue => `${issue.path}: ${issue.message}`).join("\n");
        throw new Error(`Katalogi zawierają błędy:\n${details}`);
    }

    const slot=new URLSearchParams(location.search).get('slot');
    storageKey = slot ? openSlot(slot) : config.storageKey ?? DEFAULT_STORAGE_KEY;
}

function replaceObject(target, source) {
    Object.keys(target).forEach(key => delete target[key]);
    Object.assign(target, source);
}

function notify(message, isError = false) {
    alertBox.replaceChildren();
    appendText(alertBox, "span", message);
    const dismiss = appendText(alertBox, "button", "Zamknij komunikat");
    dismiss.type = "button"; dismiss.onclick = () => { alertBox.hidden = true; };
    alertBox.hidden = false;
    alertBox.classList.toggle("error", isError);
    window.clearTimeout(notify.timeout);
    if (isError) return;
    notify.timeout = window.setTimeout(() => {
        alertBox.hidden = true;
    }, 5000);
}

function persistCharacter() {
    if (saveBlocked) return;
    if(!character.race && !character.class && !character.background && !character.name &&
        !character.perks?.length && !Object.keys(character.attributeAssignments??{}).length &&
         !Object.values(character.identity??{}).some(Boolean) && !character.skills?.length) {
        try { if(!localStorage.getItem(storageKey)) return; } catch { /* saveCharacter reports storage errors */ }
    }
    const result = saveCharacter(character, storageKey);
    if(result.saved) remember(storageKey);
    saveStatus.textContent = result.saved ? "Zapisano" : "Błąd zapisu";
    saveStatus.classList.toggle("save-error", !result.saved);
    if (!result.saved) {
        notify(`Nie udało się zapisać postaci: ${result.error}`, true);
    }
}

function scheduleSave() {
    saveStatus.textContent = "Zapisywanie…";
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(persistCharacter, 180);
}

function currentStep() {
    return config.steps[currentStepIndex];
}

function renderNavigation() {
    navigation.replaceChildren();
    mobileStepSelect.replaceChildren();

    config.steps.forEach((step, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "nav-item";
        button.dataset.step = step.id;
        button.textContent = step.label;
        button.dataset.number = String(index+1).padStart(2,'0');
        button.addEventListener("click", () => setStep(index));
        navigation.appendChild(button);

        const option = document.createElement("option");
        option.value = step.id;
        option.textContent = step.label;
        mobileStepSelect.appendChild(option);
    });
}

function itemName(item) {
    return item?.name ?? item?.label ?? item?.id ?? "Element";
}

function createImage(item, className = "option-image") {
    return createArtwork(item, {compact: className === "option-image"});
}
function setStepMessage(message) {
    stepMessage.textContent = message;
    stepMessage.hidden = !message;
}

function hidePreview() {
    preview = null;
    if (selectionPreview.open) selectionPreview.close();
    document.body.classList.remove("dialog-open");
    previewTrigger?.focus({preventScroll: true});
    selectionPreview.replaceChildren();
}

function selectedCatalogValue(step) {
    if (step.selectionField === "equipment") {
        return character.equipment?.setId ?? null;
    }
    if (step.selectionField === "perks") {
        return (character.perks ?? []).map(item => item.id);
    }
    return character[step.selectionField]?.id ?? null;
}

function makeCatalogCard(item, step) {
    const card = document.createElement("article");
    card.className = "option-card catalog-card";
    card.dataset.id = item.id;

    const selection = selectedCatalogValue(step);
    const isSelected = Array.isArray(selection)
        ? selection.includes(item.id)
        : selection === item.id;
    card.classList.toggle("selected", isSelected);
    card.addEventListener("click",event=>{if(!event.target.closest('button'))previewButton.click()});
    card.appendChild(createImage(item));

    const content = document.createElement("div");
    content.className = "option-content";
    const heading = document.createElement("h2");
    heading.textContent = itemName(item);
    const short = document.createElement("p");
    short.textContent = item.catalogHint ?? (item.originPerkId ? item.beginnerDescription.split('.')[0] : item.adventureKit ? 'Zwykłe ubranie' : item.playStyle?.split('•')[0] || item.beginnerDescription || item.description || '');
    const status = document.createElement("span");
    status.className = "option-status";
    status.textContent = statusLabel(item);
    const previewButton = document.createElement("button");
    previewButton.type = "button";
    previewButton.className = "preview-option-button";
    previewButton.textContent = isSelected ? "Wybrane · zobacz" : "Podgląd";
    previewButton.setAttribute("aria-label", `${isSelected ? "Wybrane. " : ""}Podgląd: ${itemName(item)}`);
    previewButton.setAttribute("aria-haspopup", "dialog");
    previewButton.addEventListener("click", () => showPreview(step, item));

    content.append(heading, short);
    if (status.textContent) content.appendChild(status);
    content.appendChild(previewButton);
    card.appendChild(content);
    return card;
}

function renderCatalog(step) {
    const items = catalogs[step.catalog] ?? [];
    let visibleItems = items;
    if(step.renderer==='perks'){
        if(character.background?.originPerkId){
            appendText(optionsContainer,'h2',character.perks[0]?.name??'Brak talentu');
            appendText(optionsContainer,'p',character.perks[0]?.description??'Sprawdź pochodzenie.');
            for(const p of choicesForStep(step))optionsContainer.appendChild(renderChoiceGroup(p));
            return;
        }
        visibleItems=items.filter(i=>!i.originOnly);
    }

    if (step.selectionField === "perks") {
        character.perks.filter(p => !items.some(i => i.id === p.id)).forEach(perk => {
            const repair = appendText(optionsContainer, "button", `Usuń nieaktualny talent: ${perk.name || "dawny wybór"}`);
            repair.type = "button";
            repair.onclick = () => {
                character.perks = character.perks.filter(p => p.id !== perk.id);
                refreshCatalogState(); renderCurrentStep(); updateSummary(); persistCharacter();
            };
        });
    }

    if (step.renderer === "equipment") {
        const classId = character.class?.id;
        visibleItems = items.filter(item => !item.classIds?.length || item.classIds.includes(classId));
    }

    if (step.renderer === "perks" && (config.choiceCounts?.perks ?? 0) === 0) {
        setStepMessage("W tej konfiguracji nie ma wyboru talentu.");
    }

    if (visibleItems.length === 0) {
        setStepMessage(step.renderer === "equipment" && !character.class
            ? "Najpierw wybierz klasę, aby zobaczyć dostępne zestawy."
            : "Brak dostępnych elementów w tym katalogu.");
        return;
    }

    optionsContainer.classList.add("catalog-grid");
    visibleItems.forEach(item => optionsContainer.appendChild(makeCatalogCard(item, step)));
}

function appendText(parent, tagName, text, className = "") {
    const element = document.createElement(tagName);
    element.textContent = text;
    if (className) element.className = className;
    parent.appendChild(element);
    return element;
}

function showPreview(step, item) {
    previewTrigger = document.activeElement;
    preview = {step, item};
    selectionPreview.replaceChildren();
    selectionPreview.scrollTop = 0;
    selectionPreview.classList.add("preview-panel");
    selectionPreview.appendChild(createImage(item, "preview-image"));

    const body = document.createElement("div");
    body.className = "preview-content";
    appendText(body, "p", step.label, "eyebrow");
    const previewTitle = appendText(body, "h2", itemName(item));
    previewTitle.id = "preview-title";
    appendText(body, "p", item.storyDescription ?? item.description ?? "Opis w przygotowaniu.");
    if (item.beginnerDescription) appendText(body, "p", item.beginnerDescription);
    if (item.playStyle) appendText(body, "p", `Styl gry: ${item.playStyle}`);
    if (item.difficulty) appendText(body, "p", `Trudność: ${item.difficulty}`);
    if (item.suggestedAttributes?.length) {
        const names = item.suggestedAttributes.map(id => itemName(catalogs.attributes.find(attribute => attribute.id === id)));
        appendText(body, "p", `Sugerowane cechy: ${names.join(", ")}`);
    }
    if (item.automaticAbilityIds?.length) {
        const names = item.automaticAbilityIds.map(id => itemName(catalogs.abilities.find(ability => ability.id === id)));
        appendText(body, "p", `Zdolności automatyczne: ${names.join(", ")}`);
    }
    (item.selectableAbilityPools ?? []).forEach(pool => appendText(body, "p", `${pool.label}: ${pool.requiredCount ?? 0} wymaganych / maks. ${pool.maximumCount ?? pool.requiredCount ?? 0}`));
    (item.spellChoicePools ?? []).forEach(pool => appendText(body, "p", `${pool.label}: ${pool.requiredCount ?? 0} wymaganych / maks. ${pool.maximumCount ?? pool.requiredCount ?? 0}`));
    if (item.skillChoiceCount) appendText(body, "p", `Liczba biegłości do wyboru: ${item.skillChoiceCount}`);
    if (item.equipmentProficiencies) appendText(body,"p",`Biegłości w wyposażeniu: ${item.equipmentProficiencies}`);
    if (item.equipmentSetIds?.length) {
        const names = item.equipmentSetIds.map(id => itemName(catalogs["equipment-sets"].find(set => set.id === id)));
        appendText(body, "p", `Dostępne zestawy: ${names.join(", ")}`);
    }
    (item.resources ?? []).forEach(resource => appendText(body, "p", `Zasób: ${resource.name} · maksimum ${resource.maximum ?? "—"} (roboczo)`));
    if (item.healthAttributeMultiplier) appendText(body, "p", `Zdrowie: ${item.baseHealth} + ${item.healthAttributeMultiplier} × modyfikator Kondycji.`);
    if (item.size && item.abilityIds) {
        const traits = appendText(body, "details", "");
        appendText(traits, "summary", "Cechy i wybory rasowe");
        for (const id of item.abilityIds) {
            const ability = catalogs.abilities.find(a=>a.id===id);
            if (ability) {
                appendText(traits, "h3", ability.name);
                appendText(traits, "p", ability.description);
            }
        }
        for (const choice of item.pendingChoices ?? []) {
            const options = catalogs[choice.optionsSource] ?? [];
            const names = (choice.optionIds ?? []).map(id=>options.find(o=>o.id===id)?.name).filter(Boolean);
            appendText(traits,"h3",choice.label + " (" + choice.requiredCount + ")");
            appendText(traits,"p", names.join(" · "));
        }
    } else if (item.rulesText) {
        const rules = appendText(body, "details", "");
        appendText(rules, "summary", item.originPerkId?"Cechy i biegłości":"Zasady klasy");
        appendText(rules, "p", item.rulesText);
    }
    for (const issue of item.completionIssues ?? []) appendText(body, "p", `Do ustalenia: ${issue}`, "selection-problem");

    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "Więcej informacji";
    details.appendChild(summary);
    const list = document.createElement("ul");
    const detailLines = [];
    if (Number.isFinite(item.baseHealth)) detailLines.push(`Bazowe zdrowie: ${item.baseHealth} (roboczo)`);
    if (item.baseMana !== null && item.baseMana !== undefined) detailLines.push(`Bazowa mana: ${item.baseMana} (roboczo)`);
    if (item.description) detailLines.push(item.description);
    if (!item.size) [...new Set([...(item.abilityIds ?? []), ...(item.automaticAbilityIds ?? [])])].forEach(id => {
        const ability = catalogs.abilities.find(a => a.id === id);
        if (ability) detailLines.push(`${ability.name}: ${ability.description || ability.shortDescription || "Opis w przygotowaniu."}`);
    });
    (item.itemIds ?? []).forEach(id => {
        const equipment = catalogs.equipment.find(e => e.id === id);
        if (equipment) detailLines.push(`${equipment.name}: ${equipment.description || ""}`);
    });
    detailLines.forEach(line => appendText(list, "li", line));
    details.appendChild(list);
    if (detailLines.length) body.appendChild(details);

    const controls = document.createElement("div");
    controls.className = "preview-controls";
    const confirmButton = document.createElement("button");
    confirmButton.type = "button";
    confirmButton.className = "confirm-selection-button";
    confirmButton.textContent = "perks" === step.selectionField && (character.perks ?? []).some(perk => perk.id === item.id)
        ? "Usuń talent"
        : "Zatwierdź wybór";
    confirmButton.addEventListener("click", () => confirmCatalogSelection(step, item));
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "close-preview-button";
    closeButton.textContent = "Zamknij podgląd";
    closeButton.addEventListener("click", hidePreview);
    controls.append(confirmButton, closeButton);
    body.appendChild(controls);
    selectionPreview.appendChild(body);
    selectionPreview.prepend(closeButton);
    let problem = selectionProblem(item, character, step.selectionField);
    const removing = step.selectionField === "perks" && character.perks.some(p => p.id === item.id);
    if (!removing && step.selectionField === "perks" && character.perks.length >= (config.choiceCounts?.perks ?? 0)) {
        problem = "Osiągnięto limit talentów. Aby zamienić talent, zamknij podgląd i najpierw usuń poprzedni wybór.";
    }
    if (problem && !removing) {
        confirmButton.disabled = true;
        const reason = appendText(body, "p", problem, "selection-problem");
        reason.id = "selection-problem";
        confirmButton.setAttribute("aria-describedby", reason.id);
    }
    selectionPreview.showModal();
    document.body.classList.add("dialog-open");
    selectionPreview.scrollTop = 0;
    closeButton.focus({preventScroll: true});
}

function refreshCatalogState() {
    replaceObject(character, reconcileCharacter(character, {...catalogs, config}));
    const notices = document.getElementById("catalog-notices");
    notices.replaceChildren();
    notices.hidden = !(character.catalogNotices ?? []).length;
    if (!notices.hidden) {
        appendText(notices, "h2", "Sprawdź wcześniejsze wybory");
        character.catalogNotices.forEach(message => appendText(notices, "p", message));
        const go = appendText(notices, "button", "Przejdź do sprawdzenia postaci");
        go.type = "button";
        go.onclick = () => setStep(config.steps.findIndex(s => s.renderer === "summary"));
    }
}

function confirmCatalogSelection(step, item) {
    const removing = step.selectionField === "perks" && character.perks.some(p => p.id === item.id);
    const problem = selectionProblem(item, character, step.selectionField);
    if (problem && !removing) { notify(problem, true); return; }
    if (step.selectionField === "perks") {
        if (removing) character.perks = character.perks.filter(p => p.id !== item.id);
        else if (character.perks.length < (config.choiceCounts?.perks ?? 0)) character.perks.push(item);
        else { notify(`Możesz wybrać maksymalnie ${config.choiceCounts.perks} talentów. Najpierw usuń wybrany talent.`, true); return; }
        character.perk = character.perks[0] ?? null;
    } else if (step.renderer === "equipment") {
        character.equipment.setId = item.id;
        if (item.defaultLoadout) character.loadout = structuredClone(item.defaultLoadout);
    }
    else character[step.selectionField] = item;
    hidePreview();
    refreshCatalogState();
    renderCurrentStep();
    updateSummary();
    persistCharacter();
    optionsContainer.querySelector(`[data-id="${CSS.escape(item.id)}"] button`)?.focus({preventScroll: true});
}
function choicesForStep(step) {
    return (character.pendingChoices ?? []).filter(choice => choice.step === step.id);
}

function renderChoiceGroup(choice) {
    const available = getChoiceOptions(choice, catalogs, character).filter(i => contentStatus(i) !== "preview");
    const options = (catalogs[choice.optionsSource] ?? []).filter(i =>
        (!Array.isArray(choice.optionIds) || choice.optionIds.includes(i.id)) && (!choice.spellKind || i.kind === choice.spellKind));
    const group = document.createElement("fieldset");
    group.className = "choice-group";
    group.dataset.choiceId = choice.id;
    appendText(group, "legend", choice.label);
    const count = appendText(group, "p", "", "choice-count");
    count.setAttribute("aria-live", "polite");
    const invalid = (choice.selection ?? []).filter(id => !available.some(o => o.id === id));
    if (invalid.length) appendText(group, "p", "Wcześniejszy wybór nie jest już dostępny. Wskaż nowe opcje i zapisz wybór.", "selection-problem");

    if (!options.length) {
        appendText(group, "p", "Opcje tego wyboru nie zostały jeszcze dodane do katalogu.", "step-message");
    }

    const optionList = document.createElement("div");
    optionList.className = "choice-options";
    let searchInput,levelFilter;
    if(choice.optionsSource==='spells'&&options.length>8){
        const searchLabel=appendText(group,'label','Szukaj zaklęcia w tej puli');
        searchInput=document.createElement('input');searchInput.type='search';searchInput.placeholder='Polska lub angielska nazwa';searchLabel.append(searchInput);
        const levelLabel=appendText(group,'label','Pokaż krąg zaklęć');levelFilter=document.createElement('select');levelLabel.append(levelFilter);
        for(const [value,text] of [['','Wszystkie'],['0','Sztuczki'],['1','1. krąg'],['2','2. krąg']]){const o=appendText(levelFilter,'option',text);o.value=value;}
    }
    options.forEach(option => {
        const label = document.createElement("label");
        label.className = "choice-option";
        label.dataset.optionId=option.id;
        const input = document.createElement("input");
        input.type = "checkbox";
        input.value = option.id;
        const allowed = available.some(i => i.id === option.id);
        input.checked = allowed && (choice.selection ?? []).includes(option.id);
        input.dataset.unavailable = String(!allowed);
        input.disabled = !allowed;
        const text = document.createElement("span");
        text.textContent = itemName(option);
        label.append(input, text);
        if (!allowed) appendText(label, "small", contentStatus(option) === "preview" ? "Tylko podgląd — mechanika w przygotowaniu." : choice.uniqueSpells?'Niedostępne: zaklęcie otrzymujesz już z innego źródła lub nie spełnia wymagań puli.':"Niedostępne: nie spełniasz wymagań tego wyboru.", "selection-problem");
        if (option.description || option.shortDescription) {
            const hint=option.shortDescription ?? option.description;
            appendText(label, "small", hint.length>155 && option.description ? hint.slice(0,125).replace(/ [^ ]*$/,'')+'…' : hint);
        }
        const block = appendText(optionList,'div','','option-block');
        block.dataset.optionId=option.id;
        block.appendChild(label);
        if (option.description?.length>155 || option.rulesVersion || option.kind === 'spell' || option.kind === 'cantrip') {
            const info = appendText(block, "details", "", "choice-rule-details");
            info.dataset.optionId=option.id;
            appendText(info, "summary", `Pełne zasady: ${itemName(option)}`);
            appendText(info, "p", option.description);
            for(const line of itemDetailLines(option,character.resources))appendText(info,'p',line);
            for(const issue of option.completionIssues??[])appendText(info,'p',issue,'selection-problem');
        }
    });
    if(searchInput){const filter=()=>{const query=searchInput.value.trim().toLocaleLowerCase('pl');for(const option of options){const selected=optionList.querySelector(`input[value="${CSS.escape(option.id)}"]`)?.checked;const matches=selected||((!levelFilter.value||String(option.level)===levelFilter.value)&&`${option.name} ${option.sourceName??option.englishName??''}`.toLocaleLowerCase('pl').includes(query));for(const node of optionList.querySelectorAll(`[data-option-id="${CSS.escape(option.id)}"]`))node.hidden=!matches;}};searchInput.addEventListener('input',filter);levelFilter.addEventListener('change',filter);}
    const updateCount = () => {
        const selected = optionList.querySelectorAll("input:checked").length;
        count.textContent = "Wybrano "+selected+" z "+choice.requiredCount+(choice.maximumCount>choice.requiredCount?" (maks. "+choice.maximumCount+")":"");
        optionList.querySelectorAll("input").forEach(input => input.disabled = input.dataset.unavailable === "true" || (!input.checked && selected >= (choice.maximumCount ?? choice.requiredCount ?? 0)));
    };
    optionList.addEventListener("change",()=>{updateCount();group.dataset.dirty='true'});
    updateCount();
    group.appendChild(optionList);

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "save-choice-button";
    saveButton.textContent = choice.status==='selected'?'Zapisano ✓':'Zapisz wybór';
    saveButton.disabled=choice.status==='selected';
    optionList.addEventListener("change",()=>{
        saveButton.disabled=false;
        saveButton.textContent='Zapisz wybór';
        nextButton.disabled=true;
        setStepMessage('');
    });
    saveButton.addEventListener("click", () => {
        const selectedIds = [...optionList.querySelectorAll("input:checked")].map(input => input.value);
        const result = applyChoiceSelection(character, catalogs.abilities, choice, selectedIds, catalogs);
        if (!result.applied) {
            notify(result.message, true);
            return;
        }
        refreshCatalogState();
        updateSummary();
        persistCharacter();
        choicePage=null;
        renderCurrentStep();
        const dest=nextButton.disabled?(document.getElementById('choice-page')??title):nextButton;
        dest.focus({preventScroll:true});dest.scrollIntoView({block:dest===nextButton?'nearest':'start'});
    });
    group.appendChild(saveButton);
    return group;
}

let choicePage=null;
function paginateChoices() {
    const groups=[...optionsContainer.querySelectorAll('.choice-group')];
    if(groups.length<2)return;
    const pool=groups.map(g=>character.pendingChoices.find(p=>p.id===g.dataset.choiceId));
    const pending=pool.find(p=>p.status!=='selected');
    const bar=document.createElement('div');
    bar.className='choice-pages';
    const label=appendText(bar,'label','');
    label.htmlFor='choice-page';
    const select=document.createElement('select');
    select.id='choice-page';
    select.setAttribute('aria-label','Wybierz część etapu');
    for(const [i,p] of pool.entries())select.add(new Option((p.status==='selected'?'✓ ':'')+(i+1)+'. '+p.label,p.id));
    bar.append(select);
    optionsContainer.prepend(bar);
    function show(id){
        const i=Math.max(0,pool.findIndex(p=>p.id===id));
        groups.forEach((g,j)=>g.hidden=j!==i);
        select.value=choicePage=pool[i].id;
        label.textContent='Część '+(i+1)+' z '+groups.length+' · '+pool.filter(p=>p.status==='selected').length+' zapisano';
    }
    show(pool.some(p=>p.id===choicePage)?choicePage:(pending??pool.at(-1)).id);
    select.onchange=()=>{
        const active=groups.find(g=>!g.hidden);
        if(active?.dataset.dirty && !confirm('Porzucić niezapisane zmiany w tej części?')){
            select.value=choicePage;return;
        }
        choicePage=select.value;
        renderCurrentStep();
        document.getElementById('choice-page')?.focus();
    };
}
function renderChoices(step) {
    if (step.renderer === "choices") {
        const automatic = Object.values(character.abilities).flat().filter(a => a.sources?.some(s => !s.choiceId));
        if (automatic.length) {
            const details = document.createElement("details");
            details.className = "skill-reference-list";
            appendText(details, "summary", `Otrzymane zdolności automatyczne (${automatic.length})`);
            automatic.forEach(a => {
                const definition = catalogs.abilities.find(item => item.id === a.id);
                if (!definition) return;
                const row = appendText(details, "article", "");
                appendText(row, "h3", definition.name);
                appendText(row, "p", definition.description || definition.shortDescription);
            });
            optionsContainer.appendChild(details);
        }
    }
    const choices = choicesForStep(step);
    if (choices.length === 0) {
        setStepMessage("Nie masz dodatkowych wyborów na tym etapie. Możesz przejść dalej.");
        return;
    }
    choices.forEach(choice => optionsContainer.appendChild(renderChoiceGroup(choice)));
}

function renderSkills(step) {
    renderChoices(step);
    const skills = catalogs.skills ?? [];
    const list = document.createElement("details");
    list.className = "skill-reference-list";
    appendText(list, "summary", "Poznaj umiejętności i przykłady ich użycia");
    skills.forEach(skill => {
        const row = document.createElement("article");
        appendText(row, "h3", skill.name);
        appendText(row, "p", skill.description);
        appendText(row, "small", `Powiązana cecha: ${itemName(catalogs.attributes.find(attribute => attribute.id === skill.attributeId))}`);
        if (skill.examples?.length) appendText(row, "p", `Przykłady: ${skill.examples.join(", ")}`);
        list.appendChild(row);
    });
    optionsContainer.appendChild(list);
}

function renderAttributes() {
    const base=character.baseAttributes??character.attributes;
    const updatedStats=calculateCharacterStats(character,{...catalogs,config});
    const bonus=chosenBonus(character);
    if(character.background?.originPerkId){
        const label=appendText(optionsContainer,'label','Premie z pochodzenia — '+character.background.name);
        const select=document.createElement('select');
        select.id='background-bonus';
        select.style.cssText='display:block;width:100%;min-height:44px;margin:8px 0';
        select.add(new Option('Wybierz +2 i +1 albo trzy razy +1',''));
        const options=bonusOptions(character.background);
        options.forEach((o,i)=>{
            const text=Object.entries(o).map(([k,n])=>catalogs.attributes.find(a=>a.id===k)?.name+' +'+n).join(', ');
            select.add(new Option(text,String(i),false,JSON.stringify(o)===JSON.stringify(bonus)));
        });
        select.onchange=()=>{
            character.backgroundBonuses??={};
            if(select.value==='')delete character.backgroundBonuses[character.background.id];
            else character.backgroundBonuses[character.background.id]=options[Number(select.value)];
            refreshCatalogState();updateSummary();renderCurrentStep();persistCharacter();
            document.getElementById('background-bonus')?.focus();
        };
        label.append(select);
        appendText(optionsContainer,'p','Przydziel wartości bazowe. Premie doliczamy automatycznie, do maksymalnie 20.');
    }
    const method = config.attributeMethods?.[0];
    if (!method) {
        setStepMessage("Nie skonfigurowano metody przydzielania cech.");
        return;
    }

    const controls = document.createElement("div");
    controls.className = "attribute-controls";
    const autoButton = document.createElement("button");
    autoButton.type = "button";
    autoButton.textContent = "Przydziel sugestie klasy";
    autoButton.disabled = !character.class?.suggestedAttributes?.length;
    autoButton.addEventListener("click", () => {
        const order = [...(character.class?.suggestedAttributes ?? [])];
        const remaining = catalogs.attributes.map(attribute => attribute.id).filter(id => !order.includes(id));
        const ids = [...order, ...remaining];
        const assignments = {};
        ids.forEach((id, index) => {
            assignments[id] = method.values[index] ?? null;
        });
        Object.assign(base,assignments);
        character.attributeAssignments = Object.fromEntries(Object.entries(assignments).map(([id, value]) => [value, id]));
        refreshCatalogState();
        updateSummary();
        renderCurrentStep();
        persistCharacter();
    });
    controls.appendChild(autoButton);
    appendText(controls, "span", `${method.label}`, "draft-label");
    optionsContainer.appendChild(controls);

    const list = document.createElement("div");
    list.className = "attribute-editor";
    (catalogs.attributes ?? []).forEach(attribute => {
        const row = document.createElement("label");
        row.className = "attribute-editor-row";
        appendText(row, "span", attribute.name);
        const select = document.createElement("select");
        select.dataset.attributeId = attribute.id;
        const empty = document.createElement("option");
        empty.value = "";
        empty.textContent = "Wybierz wartość";
        select.appendChild(empty);
        const previousScore = base[attribute.id];
        if (Number.isFinite(previousScore) && !method.values.includes(previousScore)) {
            const previous = document.createElement("option");
            previous.value = String(previousScore); previous.selected = true; previous.disabled = true;
            previous.textContent = `${previousScore} — poprzednia wartość, wybierz ponownie`;
            select.appendChild(previous);
        }
        method.values.forEach(value => {
            const option = document.createElement("option");
            option.value = String(value);
            option.textContent = String(value);
            const assignedElsewhere = Object.entries(base).some(([id, score]) => id !== attribute.id && score === value);
            option.disabled = assignedElsewhere;
            option.selected = base[attribute.id] === value;
            select.appendChild(option);
        });
        select.addEventListener("change", () => {
            base[attribute.id] = select.value === "" ? null : Number(select.value);
            character.attributeAssignments = Object.fromEntries(Object.entries(base).filter(([, value]) => value !== null).map(([id, value]) => [value, id]));
            refreshCatalogState();
            updateSummary();
            renderCurrentStep();
            persistCharacter();
            optionsContainer.querySelector(`[data-attribute-id="${attribute.id}"]`)?.focus({preventScroll: true});
        });
        row.appendChild(select);
        appendText(row, "p", attribute.description);
        appendText(row, "small", `Przykłady: ${attribute.examples.join(", ")}`);
        if (bonus?.[attribute.id]) appendText(row,'strong','Premia +'+bonus[attribute.id]+' • wynik '+(character.attributes[attribute.id]??'—'));
        const modifier = updatedStats.attributes[attribute.id]?.modifier;
        appendText(row, "small", modifier === null || modifier === undefined ? "Modyfikator: —" : `Modyfikator: ${modifier}`);
        list.appendChild(row);
    });
    optionsContainer.appendChild(list);
}

function renderIdentity() {
    const fields = [
        {key: "name", label: "Imię postaci", required: true, target: character},
        {key: "playerName", label: "Imię gracza", target: character.identity},
        {key: "age", label: "Wiek", target: character.identity, type: "number"},
        {key: "gender", label: "Płeć", target: character.identity},
        {key: "appearance", label: "Wygląd", target: character.identity, multiline: true},
        {key: "personality", label: "Osobowość", target: character.identity, multiline: true},
        {key: "backstory", label: "Krótka historia", target: character.identity, multiline: true},
        {key: "notes", label: "Notatki", target: character.identity, multiline: true}
    ];
    const form = document.createElement("div");
    form.className = "identity-form";
    fields.forEach(field => {
        const label = document.createElement("label");
        label.textContent = field.label + (field.required ? " *" : "");
        const input = field.multiline ? document.createElement("textarea") : document.createElement("input");
        if (field.type) input.type = field.type;
        input.value = field.target[field.key] ?? "";
        input.required = Boolean(field.required);
        input.autocomplete = "off";
        if (field.type === "number") input.min = "0";
        input.dataset.identityKey = field.key;
        input.addEventListener("input", () => {
            field.target[field.key] = field.type === "number" && input.value !== "" ? Number(input.value) : input.value;
            nextButton.disabled = getStepIssues(currentStep()).length > 0;
            updateSummary();
            persistCharacter();
        });
        label.appendChild(input);
        form.appendChild(label);
    });
    optionsContainer.appendChild(form);
}

function renderEquipment(step) {
    optionsContainer.classList.add("catalog-grid");
    const equipmentStep = {...step, catalog: "equipment-sets", selectionField: "equipment"};
    const list = catalogs["equipment-sets"] ?? [];
    const classId = character.class?.id;
    const assigned = character.class?.equipmentSetIds ?? [];
    const visible = assigned.length
        ? assigned.map(id=>list.find(item=>item.id===id)).filter(item=>item && (!item.classIds?.length || item.classIds.includes(classId)))
        : list.filter(item=>classId && item.classIds?.includes(classId));
    const previous=list.find(item=>item.id===character.equipment?.setId && item.classIds?.includes(classId));
    if(previous && !visible.includes(previous)) {
        appendText(optionsContainer,'p','Zachowano wcześniejszy zestaw: '+previous.name+'. Wybór nowego zastąpi stare wyposażenie oraz pakiet pochodzenia.');
    }
    choicesForStep(step).forEach(choice=>optionsContainer.appendChild(renderChoiceGroup(choice)));
    if (!character.class) {
        setStepMessage("Wybierz klasę, aby zobaczyć dostępne zestawy wyposażenia.");
    }
    if (visible.length === 0) {
        setStepMessage("Dla tej klasy nie przygotowano jeszcze zestawów.");
        return;
    }
    const active = new Set(Object.values(character.abilities ?? {}).flat().map(a=>a.id));
    visible.forEach(item => {
        const card = makeCatalogCard(item, equipmentStep);
        if (item.classIds?.includes(classId) && item.recommendedStyleIds?.some(id=>active.has(id)))
            appendText(card,'p','Polecany do wybranego stylu');
        optionsContainer.appendChild(card);
    });
}

function renderSummaryStep() {
    const report = validateCompletion();
    if (report.issues.length === 0) {
        setStepMessage("Postać jest gotowa. Możesz pobrać kartę lub przejść do gry.");
    } else {
        setStepMessage("Uzupełnij wymagane pola. Wybierz pozycję poniżej, aby wrócić do odpowiedniego etapu.");
    }
    const buttonList = document.createElement("ul");
    buttonList.className = "summary-return-links";buttonList.hidden=report.valid;
    report.issues.filter((issue,i,all)=>all.findIndex(j=>j.stepId===issue.stepId)===i).forEach(issue => {
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = `Uzupełnij: ${issue.label} →`;
        button.addEventListener("click", () => setStep(config.steps.findIndex(step => step.id === issue.stepId)));
        item.appendChild(button);
        buttonList.appendChild(item);
    });
    optionsContainer.appendChild(buttonList);
    const actions = document.createElement("div");
    actions.className = "export-actions";
    const pdfButton = appendText(actions, "button", "Pobierz kartę postaci PDF");
    pdfButton.type = "button";
    pdfButton.id = "download-character-pdf";
    pdfButton.addEventListener("click", async () => {
        const completion = validateCompletion();
        if (!completion.valid) {
            renderSummaryStepError();
            return;
        }
        pdfButton.disabled = true;
        pdfButton.textContent = "Przygotowywanie PDF…";
        const filename = pdfFilename(character.name);
        try {
            const blob = await generateCharacterPdf(character, {...catalogs, config});
            downloadPdfBlob(blob, filename);
            notify("Karta PDF jest gotowa. Rozpoczęto pobieranie.");
        } catch (error) {
            notify(`Nie udało się wygenerować PDF: ${error.message}`, true);
        } finally {
            pdfButton.disabled = false;
            pdfButton.textContent = "Pobierz kartę postaci PDF";
        }
    });
    const printButton = appendText(actions, "button", "Wydrukuj kartę postaci");
    printButton.type = "button";
    printButton.addEventListener("click", () => window.print());
    const jsonButton = appendText(actions, "button", "Eksportuj dane postaci JSON");
    jsonButton.type = "button";
    jsonButton.addEventListener("click", exportCharacter);
    pdfButton.hidden=!report.valid;
    printButton.hidden=!report.valid;
    const overview=appendText(optionsContainer,'article','','ready-hero');
    appendText(overview,'h2',character.name||'Twój bohater');
    appendText(overview,'p',[character.race?.name,character.class?.name,character.background?.name].filter(Boolean).join(' · '));
    optionsContainer.prepend(overview);
    optionsContainer.appendChild(actions);
    if (character.class?.rulesVersion) {
        const draftButton = appendText(actions, "button", "Pobierz PDF roboczy — z listą braków");
        draftButton.hidden=report.valid;
        draftButton.type = "button";
        draftButton.addEventListener("click", async () => {
            draftButton.disabled = true;
            try { downloadPdfBlob(await generateCharacterPdf(character, {...catalogs,config}, {draft:true}), pdfFilename(character.name,true)); }
            catch(error) { notify(error.message,true); }
            finally { draftButton.disabled = false; }
        });
        const play=appendText(optionsContainer,'details','','play-drawer');
        appendText(play,'summary','Podczas gry · zdrowie, zdolności i zasoby');
        renderClassPlay(play,character,{...catalogs,config},()=>{updateSummary();persistCharacter();});
    }
}

function renderSummaryStepError() {
    renderCurrentStep();
    notify("Postać jest niekompletna. Uzupełnij wybory wskazane w podsumowaniu.", true);
    optionsContainer.querySelector(".summary-return-links button")?.focus();
}

function renderCurrentStep() {
    const step = currentStep();
    if (!step) return;
    optionsContainer.replaceChildren();
    optionsContainer.classList.remove("catalog-grid");
    setStepMessage("");
    hidePreview();

    title.textContent = step.title;
    document.getElementById('chapter').textContent='Krok '+(currentStepIndex+1)+' z '+config.steps.length;
    title.textContent=({race:'Wybierz rasę',class:'Wybierz klasę',background:'Wybierz pochodzenie',equipment:'Wybierz zestaw',identity:'Poznajmy bohatera',summary:'Karta postaci'})[step.id]??step.title;
    description.textContent = step.description ?? "";
    const tutorial = tutorials.get(step.id);
    intro.textContent = tutorial?.intro ?? "";
    explanation.textContent = [tutorial?.intro,tutorial?.help].filter(Boolean).join(" ");
    explanation.hidden = true;
    infoToggle.setAttribute("aria-expanded", "false");

    const renderer = {
        catalog: () => renderCatalog(step),
        choices: () => renderChoices(step),
        skills: () => renderSkills(step),
        attributes: renderAttributes,
        perks: () => renderCatalog(step),
        equipment: () => renderEquipment(step),
        identity: renderIdentity,
        summary: renderSummaryStep
    }[step.renderer];

    if (renderer) { renderer(); paginateChoices(); }
    else setStepMessage(`Nieznany typ etapu: ${step.renderer}`);

    config.steps.forEach((configuredStep, index) => {
        const button = navigation.querySelector(`[data-step="${configuredStep.id}"]`);
        button.classList.toggle("active", index === currentStepIndex);
        button.classList.toggle("completed", stepIsComplete(configuredStep));
        if (index === currentStepIndex) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
    });
    mobileStepSelect.value = step.id;
    progress.max = config.steps.length;
    progress.value = currentStepIndex + 1;
    progress.textContent = `${currentStepIndex + 1} z ${config.steps.length}`;
    progressText.textContent = `Etap ${currentStepIndex + 1} z ${config.steps.length}`;
    previousButton.disabled = currentStepIndex === 0;
    nextButton.textContent = currentStepIndex === config.steps.length - 1 ? "Koniec" : "Dalej";
    nextButton.disabled = currentStepIndex === config.steps.length - 1 || getStepIssues(step).length > 0;
    character.currentStep = step.id;
    const issues = getStepIssues(step);
    if(issues.length && step.renderer==='attributes' && character.background?.originPerkId && !chosenBonus(character))setStepMessage('Wybierz premię za pochodzenie nad listą cech.');
    if(issues.length && step.renderer !== 'summary' && !document.getElementById('choice-page') && !['race','class','background','equipment','identity','attributes'].includes(step.id))setStepMessage(issues[0]);
    const requirements = document.getElementById("step-requirements");
    const selection = selectedCatalogValue(step);
    if (step.renderer==='perks' && character.background?.originPerkId) requirements.textContent='Talent przyznano z pochodzenia. Uzupełnij jego dodatkowe wybory, jeśli są dostępne.';
    else if (step.renderer === "perks") requirements.textContent = `Wybierz talentów: ${config.choiceCounts?.perks ?? 0}. Wybrano: ${character.perks.length}.`;
    else if (["catalog", "equipment"].includes(step.renderer)) requirements.textContent = `Wybierz 1 element. ${selection ? "Wybór zapisany — możesz go zmienić." : "Otwórz podgląd i zatwierdź wybór."}`;
    else if (step.renderer === "attributes") requirements.textContent = `Przydziel wszystkie ${catalogs.attributes.length} wartości. Możesz skorzystać z sugestii klasy.`;
    else if (step.renderer === "identity") requirements.textContent = "Wymagane jest tylko imię postaci. Pozostałe pola są opcjonalne.";
    else requirements.textContent = "";
    if(['catalog','equipment'].includes(step.renderer)){
        const selected = (catalogs[step.catalog??'equipment-sets']??[]).find(i=>i.id===selection);
        requirements.textContent=selected?'✓ Wybrano: '+selected.name+' · możesz przejść dalej':'Otwórz kartę, aby poznać szczegóły i wybrać jedną opcję.';
    }
    if(step.id==='attributes')requirements.textContent='Rozdziel wartości samodzielnie lub skorzystaj z sugestii klasy.'+(character.background?.originPerkId?' Wybierz też premie z pochodzenia.':'');
    if(step.id==='identity')requirements.textContent='Wpisz imię. Pozostałe pola możesz zostawić na później.';
    if(issues.length && selectedCatalogValue(step) && ['race','class','background','equipment'].includes(step.id))setStepMessage(issues[0]);
    if(step.id==='summary')nextButton.hidden=true;else nextButton.hidden=false;
    if(document.getElementById('choice-page'))requirements.textContent='';
    if(!issues.length && step.renderer!=='summary')nextButton.textContent='Dalej →';
    else if(step.id!=='summary')nextButton.textContent='Dalej';
}

function setStep(index) {
    if (index < 0 || index >= config.steps.length) return;
    if (optionsContainer.querySelector('.choice-group[data-dirty]') &&
        !confirm('Opuścić etap bez zapisania ostatniego wyboru?')) {
        mobileStepSelect.value = config.steps[currentStepIndex].id;
        return;
    }
    choicePage=null;
    if(summaryPanel.open)summaryPanel.close();
    currentStepIndex = index;
    renderCurrentStep();
    persistCharacter();
    title.focus({preventScroll: true});
    window.scrollTo(0,0);
}

function getStepIssues(step) {
    return sharedStepIssues(character, catalogs, config, step);
}

function stepIsComplete(step) {
    if(step.renderer==='summary')return validateCompletion().valid;
    if(['skills','choices'].includes(step.renderer) && !character.class)return false;
    return getStepIssues(step).length === 0;
}

function validateCompletion() {
    return sharedCompletion(character, catalogs, config);
}
function renderList(container, items, renderItem) {
    container.replaceChildren();
    if (items.length === 0) {
        appendText(container, "li", "Brak wybranych elementów.", "empty-ability");
        return;
    }
    items.forEach(item => {
        const row = document.createElement("li");
        renderItem(row, item);
        container.appendChild(row);
    });
}

function updateSummary() {
    document.getElementById("summary-name").textContent = character.name || "Bez imienia";
    document.getElementById("summary-race").textContent = character.race?.name ?? "Nie wybrano rasy";
    document.getElementById("summary-class").textContent = character.class?.name ?? "Nie wybrano klasy";
    document.getElementById("summary-background").textContent = character.background?.name ?? "Nie wybrano pochodzenia";

    const identityContainer = document.getElementById("summary-identity");
    identityContainer.replaceChildren();
    const identityLabels = [
        ["playerName", "Gracz"],
        ["age", "Wiek"],
        ["gender", "Płeć"],
        ["appearance", "Wygląd"],
        ["personality", "Osobowość"],
        ["backstory", "Historia"],
        ["notes", "Notatki"]
    ];
    identityLabels.forEach(([key, label]) => {
        const value = character.identity?.[key];
        if (value === null || value === undefined || value === "") return;
        appendText(identityContainer, "dt", label);
        appendText(identityContainer, "dd", value);
    });

    currentStats = calculateCharacterStats(character, {...catalogs, config});
    character.stats = currentStats.stats;

    const statsContainer = document.getElementById("summary-stats");
    statsContainer.replaceChildren();
    const statLabels = [
        ["maxHp", "Maks. zdrowie"],
        ["armorClass", "Pancerz"],
        ["maxMana", "Mana"],
        ["initiative", "Inicjatywa"],
        ["speed", "Prędkość"]
    ];
    statLabels.forEach(([key, label]) => {
        const stat = document.createElement("div");
        stat.className = "stat";
        appendText(stat, "span", label);
        appendText(stat, "strong", currentStats.stats[key] ?? "—");
        statsContainer.appendChild(stat);
    });

    for (const line of currentStats.ancestry.lines.slice(0, currentStats.ancestry.spells.length ? -1 : undefined)) {
        const row = appendText(statsContainer, "div", line, "stat");
        row.style.gridColumn = "1 / -1";
    }
    const attributesContainer = document.getElementById("summary-attributes");
    attributesContainer.replaceChildren();
    (catalogs.attributes ?? []).forEach(attribute => {
        const row = document.createElement("div");
        row.className = "attribute";
        appendText(row, "span", attribute.name);
        const value = character.attributes[attribute.id];
        const modifier = currentStats.attributes[attribute.id]?.modifier;
        const attributeText = value === null
            ? "—"
            : modifier === null || modifier === undefined
                ? String(value)
                : `${value} (${modifier >= 0 ? "+" : ""}${modifier})`;
        appendText(row, "strong", attributeText);
        const boost=chosenBonus(character)?.[attribute.id];
        if(boost)appendText(row,'small','Pochodzenie +'+boost);
        attributesContainer.appendChild(row);
    });

    renderList(document.getElementById("summary-skills"), character.class?.rulesVersion ? catalogs.skills : character.skills, (row, assignment) => {
        const skill = catalogs.skills.find(item => item.id === (typeof assignment === "string" ? assignment : assignment.id));
        appendText(row, "strong", skill?.name ?? assignment.id);
        if (character.expertise?.some(e=>e.id===skill?.id)) appendText(row,"small","Ekspertyza — podwójna premia z biegłości");
        if(character.background?.skillIds?.includes(skill?.id))appendText(row,'small','Biegłość z pochodzenia');
        const bonus = currentStats.skills[skill?.id];
        appendText(row, "span", bonus === null || bonus === undefined ? "Premia: —" : `Premia: ${bonus}`);
    });
    const racialSpells = currentStats.ancestry.spells;
    const originSpells=currentStats.originMagic.spells;
    const knownSpells=[...new Map([...character.spells,...racialSpells,...originSpells].map(s=>[s.id,s])).values()];
    renderList(document.getElementById("summary-spells"), knownSpells, (row, assignment) => {
        const spell = catalogs.spells.find(item => item.id === (typeof assignment === "string" ? assignment : assignment.id));
        appendText(row, "strong", (spell?.name ?? assignment.id) + (racialSpells.some(s=>s.id===assignment.id) ? " • magia rasowa" : "") + (originSpells.some(s=>s.id===assignment.id)?" • magia pochodzenia":""));
        appendText(row, "span", spell?.kind === "cantrip" ? "Sztuczka" : "Zaklęcie");
        if(spell){const details=appendText(row,'details','');appendText(details,'summary','Opis i zasady');appendText(details,'p',spell.description);for(const line of itemDetailLines(spell,character.resources))appendText(details,'p',line);}
    });
    renderList(document.getElementById("summary-perks"), character.perks ?? [], (row, perk) => {
        appendText(row, "strong", perk.name);
        appendText(row, "p", perk.description);

    });

    const abilitiesContainer = document.getElementById("summary-abilities");
    abilitiesContainer.replaceChildren();
    ABILITY_CATEGORIES.forEach(category => {
        const section = document.createElement("section");
        section.className = "summary-section";
        const heading = document.createElement("h3");
        heading.className = "summary-category-heading";
        const icon = document.createElement("img");
        icon.src = category.icon;
        icon.alt = "";
        heading.append(icon, document.createTextNode(category.title));
        section.appendChild(heading);
        const list = document.createElement("ul");
        list.className = "ability-list";
        const assignments = character.abilities[category.key] ?? [];
        renderList(list, assignments, (row, assignment) => {
            const id = typeof assignment === "string" ? assignment : assignment.id;
            const ability = catalogs.abilities.find(item => item.id === id);
            appendText(row, "strong", ability?.name ?? id);
            if (ability?.shortDescription) appendText(row, "p", ability.shortDescription);
        });
        section.appendChild(list);
        abilitiesContainer.appendChild(section);
    });

    renderList(document.getElementById("summary-equipment"), character.equipment?.items ?? [], (row, assignment) => {
        const id = typeof assignment === "string" ? assignment : assignment.id;
        const item = catalogs.equipment.find(candidate => candidate.id === id);
        appendText(row, "strong", item?.name ?? id);
        if (item?.description) appendText(row, "p", item.description);
    });

    const resourcesSection = document.getElementById("summary-resources-section");
    resourcesSection.hidden = !(character.resources?.length);
    renderList(document.getElementById("summary-resources"), currentStats.resources ?? [], (row, resource) => {
        appendText(row, "strong", resource.name ?? resource.id);
        appendText(row, "span", `Maksimum: ${resource.maximum ?? "—"} · robocze`);
    });

    const choicesSection = document.getElementById("summary-choices-section");
    const unfinishedChoices = (character.pendingChoices ?? []).filter(choice => choice.status !== "selected");
    choicesSection.hidden = unfinishedChoices.length === 0;
    renderList(document.getElementById("summary-choices"), unfinishedChoices, (row, choice) => {
        appendText(row, "strong", choice.label);
        const source = choice.sources?.[0];
        appendText(row, "button", "Uzupełnij", "summary-return-button");
        row.querySelector("button").type = "button";
        row.querySelector("button").addEventListener("click", () => {
            const index = config.steps.findIndex(step => step.id === choice.step);
            if (index >= 0) setStep(index);
        });

    });

    const validationList = document.getElementById("summary-validation");
    validationList.replaceChildren();
    const report = validateCompletion();
    if (report.valid) {
        appendText(validationList, "li", "Wszystkie wymagane wybory są kompletne.");
    } else {
        report.issues.forEach(issue => {
            const row = document.createElement("li");
            appendText(row, "span", issue.message);
            const button = appendText(row, "button", `Wróć: ${issue.label}`);
            button.type = "button";
            button.addEventListener("click", () => setStep(config.steps.findIndex(step => step.id === issue.stepId)));
            validationList.appendChild(row);
        });
    }

    renderPrintSheet(currentStats);
}

function renderPrintSheet(stats) {
    const sheet = document.getElementById("print-sheet");
    sheet.replaceChildren();
    appendText(sheet, "h1", character.name || "Bez imienia");
    appendText(sheet, "p", `${character.race?.name ?? "Nie wybrano rasy"} · ${character.class?.name ?? "Nie wybrano klasy"} · ${character.background?.name ?? "Nie wybrano pochodzenia"}`);
    if (character.identity?.playerName) appendText(sheet, "p", `Gracz: ${character.identity.playerName}`);
    [
        ["Wiek", character.identity?.age],
        ["Płeć", character.identity?.gender],
        ["Wygląd", character.identity?.appearance],
        ["Osobowość", character.identity?.personality],
        ["Historia", character.identity?.backstory],
        ["Notatki", character.identity?.notes]
    ].forEach(([label, value]) => {
        if (value !== null && value !== undefined && value !== "") appendText(sheet, "p", `${label}: ${value}`);
    });
    appendText(sheet, "p", `Zdrowie: ${stats.stats.maxHp ?? "—"} · Pancerz: ${stats.stats.armorClass ?? "—"} · Inicjatywa: ${stats.stats.initiative ?? "—"}`);
    const section = document.createElement("section");
    appendText(section, "h2", "Cechy");
    (catalogs.attributes ?? []).forEach(attribute => appendText(section, "p", `${attribute.name}: ${character.attributes[attribute.id] ?? "—"}`));
    sheet.appendChild(section);
    appendText(sheet, "h2", "Zdolności");
    ABILITY_CATEGORIES.forEach(category => {
        const abilities = (character.abilities[category.key] ?? []).map(assignment => {
            const id = typeof assignment === "string" ? assignment : assignment.id;
            return catalogs.abilities.find(ability => ability.id === id)?.name;
        }).filter(Boolean);
        if (abilities.length) appendText(sheet, "p", `${category.title}: ${abilities.join(", ")}`);
    });
    appendText(sheet, "h2", "Umiejętności");
    (character.skills ?? []).forEach(assignment => {
        const id = typeof assignment === "string" ? assignment : assignment.id;
        appendText(sheet, "p", catalogs.skills.find(skill => skill.id === id)?.name ?? id);
    });
    appendText(sheet, "h2", "Zaklęcia i sztuczki");
    (character.spells ?? []).forEach(assignment => {
        const id = typeof assignment === "string" ? assignment : assignment.id;
        appendText(sheet, "p", catalogs.spells.find(spell => spell.id === id)?.name ?? id);
    });
    appendText(sheet, "h2", "Talenty");
    (character.perks ?? []).forEach(perk => appendText(sheet, "p", perk.name));
    appendText(sheet, "h2", "Wyposażenie");
    (character.equipment?.items ?? []).forEach(assignment => {
        const id = typeof assignment === "string" ? assignment : assignment.id;
        appendText(sheet, "p", catalogs.equipment.find(item => item.id === id)?.name ?? id);
    });
}

function updateTopIdentity() {
    document.getElementById("summary-name").textContent = character.name || "Bez imienia";
}

function exportCharacter() {
    const blob = new Blob([serializeCharacter(character)], {type: "application/json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(character.name || "postac").toLowerCase().replace(/[^a-z0-9-]+/g, "-")}.json`;
    link.click();
    URL.revokeObjectURL(url);
}

function importCharacterText(text) {
    const imported = parseCharacterFile(text);
    persistCharacter();
    if(saveStatus.classList.contains("save-error")) throw Error("Najpierw pobierz kopię obecnej postaci.");
    storageKey=openSlot("new");
    saveBlocked = false;
    choicePage=null;
    replaceObject(character, imported);
    refreshCatalogState();
    const stepIndex = config.steps.findIndex(step => step.id === character.currentStep);
    currentStepIndex = stepIndex >= 0 ? stepIndex : 0;
    persistCharacter();
    renderCurrentStep();
    updateSummary();
}

function startNewCharacter() {
    persistCharacter();
    if(saveStatus.classList.contains('save-error')) return;
    storageKey=openSlot('new');
    choicePage=null;
    replaceObject(character, createCharacter());
    saveBlocked = false;
    refreshCatalogState();
    currentStepIndex = 0;
    renderCurrentStep();
    updateSummary();
    saveStatus.textContent = "Nowa postać";
}

function backupCurrentSave() {
    try {
        const raw = localStorage.getItem(storageKey);
        if (raw) localStorage.setItem(`${storageKey}-backup`, raw);
    } catch { notify("Nie udało się utworzyć kopii zapisu. Możesz zachować dane przyciskiem Eksportuj JSON.", true); }
}

function bindEvents() {
    window.addEventListener("storage", event => {
        if (event.key !== storageKey || event.newValue === JSON.stringify(character)) return;
        saveBlocked = true;
        saveStatus.textContent = "Zapis wstrzymany";
        notify("Postać zmieniono w innej karcie. Zapis w tej karcie został wstrzymany, aby nie nadpisać nowszych danych. Wyeksportuj swoje dane lub odśwież stronę.", true);
    });
    selectionPreview.addEventListener("cancel", event => {event.preventDefault(); hidePreview();});
    const files=document.getElementById('files');
    document.getElementById('open-files').onclick=()=>files.showModal();
    files.addEventListener('click',e=>{if(e.target.closest('button'))files.close();},true);
    document.getElementById('jump-summary').onclick=()=>{
        summaryPanel.showModal();
        summaryPanel.scrollTop=0;
        document.getElementById('back-to-step').focus({preventScroll:true});
    };
    for(const id of ['back-to-step','back-to-step-bottom'])document.getElementById(id).onclick=()=>summaryPanel.close();
    const keyboardState = () => {
        const editing = document.activeElement?.matches('textarea, input:not([type=checkbox]):not([type=radio])');
        document.body.classList.toggle("keyboard-open", editing || (window.visualViewport?.height ?? innerHeight) < 450);
    };
    document.addEventListener("focusin", keyboardState);
    document.addEventListener("focusout", () => setTimeout(keyboardState, 0));
    window.visualViewport?.addEventListener("resize", keyboardState);
    mobileStepSelect.addEventListener("change", () => {
        setStep(config.steps.findIndex(step => step.id === mobileStepSelect.value));
    });
    previousButton.addEventListener("click", () => setStep(currentStepIndex - 1));
    nextButton.addEventListener("click", () => setStep(currentStepIndex + 1));
    infoToggle.addEventListener("click", () => {
        const expanded = infoToggle.getAttribute("aria-expanded") === "true";
        infoToggle.setAttribute("aria-expanded", String(!expanded));
        explanation.hidden = expanded;
    });
    document.getElementById("export-character").addEventListener("click", exportCharacter);
    document.getElementById("import-character").addEventListener("click", () => importFile.click());
    document.getElementById("new-character").addEventListener("click", startNewCharacter);
    importFile.addEventListener("change", async () => {
        const file = importFile.files?.[0];
        if (!file) return;
        try {
            importCharacterText(await file.text());
            notify("Postać została zaimportowana.");
        } catch (error) {
            notify(`Nie udało się zaimportować postaci: ${error.message}`, true);
        } finally {
            importFile.value = "";
        }
    });
    document.getElementById("print-character").addEventListener("click", () => window.print());

    window.addEventListener("beforeunload", persistCharacter);
}

function renderCatalogCardInPreview() {
    if (!preview) return;
}

function activateRestoredChoiceState() {
    character.pendingChoices ??= [];
    character.choiceSelections ??= [];
    character.skills ??= [];
    character.spells ??= [];
    character.resources ??= [];
    character.equipment ??= {setId: null, items: []};
    character.equipment.items ??= [];
}

function normalizeRestoredChoices() {
    character.pendingChoices.forEach(choice => {
        const definition = catalogs.abilities.find(ability => ability.id === choice.abilityId);
        if (!definition?.pendingChoice) return;

        Object.assign(choice, definition.pendingChoice, {
            requiredCount: definition.pendingChoice.requiredCount ?? definition.pendingChoice.count ?? 0,
            maximumCount: definition.pendingChoice.maximumCount ?? definition.pendingChoice.count ?? 0,
            selection: choice.selection ?? [],
            status: choice.status ?? "pending"
        });
    });
}

async function initialize() {
    try {
        await loadData();
        const restored = loadCharacter(storageKey);
        saveBlocked = Boolean(restored.error);
        if (restored.restored) backupCurrentSave();
        replaceObject(character, restored.character);
        activateRestoredChoiceState();
        refreshCatalogState();
        renderNavigation();
        const savedStep = config.steps.findIndex(step => step.id === character.currentStep);
        currentStepIndex = savedStep >= 0 ? savedStep : 0;
        bindEvents();
        renderCurrentStep();
        updateSummary();
        if (restored.restored) persistCharacter();
        saveStatus.textContent = saveBlocked ? 'Zapis wstrzymany' : restored.restored ? 'Wczytano' : '';
        if (restored.error) notify(`Poprzedniego zapisu nie można było wczytać: ${restored.error} Nie nadpisano go. Możesz wyeksportować bieżącą postać lub użyć Nowa postać, aby rozpocząć nowy zapis.`, true);
    } catch (error) {
        console.error(error);
        notify(error.message, true);
        optionsContainer.textContent = "Nie udało się uruchomić kreatora.";
    }
}

initialize();

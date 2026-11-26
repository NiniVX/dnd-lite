// ---------------------
// ----- < Setup > -----
// ---------------------


// Variablen
const SAVE_KEY = "dnd-lite-save";

const stats = [
    { id: "health",       label: "Health"       ,result: { base: 25, perPoint: 5, name: "Max. HP" }},
    { id: "intelligence", label: "Intelligence" ,result: { base: 10, perPoint: 5, name: "Max. Mana" }},
    { id: "endurance",    label: "Endurance" },
    { id: "strength",     label: "Strength" },
];

const affinities = [
    { id: "melee",    label: "Melee Weapon Affinity" },
    { id: "ranged",     label: "Ranged Weapon Affinity" },
    { id: "magic",     label: "Magic Item Affinity" },
];

const values = [
    {group: "offensive", label: "Offensive Stats", stat_values: [
        { id: "strength", label: "Strength" },
        { id: "melee", label: "Melee Weapon Affinity" },
        { id: "ranged", label: "Ranged Weapon Affinity" },
    ]},
    {group: "magic", label: "Magic Stats", stat_values: [
        { id: "intelligence", label: "Intelligence" },
        { id: "magic", label: "Magic Item Affinity" },
    ]},
    {group: "defence", label: "Defensive Stats", stat_values: [
        { id: "health", label: "Health" },
        { id: "endurance", label: "Endurance" },
        { id: "defence", label: "Defence" },
    ]},
]

const points = {};
const outputs = {};
let items = [
    //{ id: 0, name: "Test Sword", equipped: true, damages:{base: 2, dice: "1d4"}, bonuses: { strength: 2, melee: 1 } },
    //{ id: 1, name: "Test Sword 2", equipped: false, damages:{base: 5, dice: "3d4"}, bonuses: { strength: -1, health: 3 } },
    //{ id: 2, name: "Test Sword 3", equipped: false, damages:{base: 0}, bonuses: { strength: -1, health: 3 } },
];

let nextItemId = 0;
let pendingBonuses = {};
let pendingRow;

load();


// Link zum HTML
const statList = document.getElementById("stat-list");
const affinityList = document.getElementById("affinity-list");
const calcButton = document.getElementById("button_calc");
const calcOutput = document.getElementById("calc_result");
const valueList = document.getElementById("value-list");
const itemList = document.getElementById("item-list");

calcButton.addEventListener("click", damageCalculator);



// --------------------
// ----- < Code > -----
// --------------------


//Stats Row erstellen
for (const stat of stats) {
    const row = document.createElement("div");
    row.className = "basic-row stat-row";

    let resultHtml = "";
    if (stat.result) {
        resultHtml = `<span>= <span id="${stat.id}_result">${stat.result.base}</span> ${stat.result.name}</span>`;
    }

    row.innerHTML = `
        <label for="${stat.id}_input">${stat.label}:</label>
        <input type="number" id="${stat.id}_input" min="0" placeholder="0">
        ${resultHtml}
    `;

    statList.appendChild(row);

    const input = row.querySelector("input");
    input.value = points[stat.id] ?? "";

    if (stat.result) {
        outputs[stat.id] = document.getElementById(`${stat.id}_result`);
    }

    input.addEventListener("input", () => {
        points[stat.id] = Number(input.value);
        render();
    });
}

//Affinities Row erstellen
for (const affinity of affinities) {
    const row = document.createElement("div");
    row.className = "basic-row affinity-row";

    row.innerHTML = `
        <label for="${affinity.id}_input">${affinity.label}:</label>
        <input type="number" id="${affinity.id}_input" min="0" placeholder="0">
    `;

    affinityList.appendChild(row);

    const input = row.querySelector("input");
    input.value = points[affinity.id] ?? "";

    input.addEventListener("input", () => {
        points[affinity.id] = Number(input.value);
        render();
    });
}


render();



// -------------------------
// ----- < Functions > -----
// -------------------------

function calcBase(stat) {
    const p = points[stat.id] ?? 0;
    return stat.result.base + (p * stat.result.perPoint);
}

function calcTotal(stat) {
    const p = getTotal(stat.id) ?? 0;
    return stat.result.base + (p * stat.result.perPoint);
}

function getTotal(id) {
    let total = points[id] ?? 0;
    for (const i of items){
        if (!i.equipped) continue;
        total += i.bonuses[id] ?? 0;
    }
    return total;
}

function getLabel(id) {
    for (const group of values){
        for (const stat of group.stat_values){
            if (stat.id != id) continue;
            return stat.label;
        }       
    }
}

function createItem() {
    const newItem = {
    id: nextItemId++,
    name: itemNameInput.value,
    equipped: false,
    damages: { base: Number(itemDamageInput.value), dice: itemDiceInput.value },
    bonuses: structuredClone(pendingBonuses),
    }; 

    if (newItem.name.length == 0){newItem.name = "Item"}

    pendingBonuses = {};

    items.push(newItem);
    render();
}

function addBonusToPending() {
    if (Number(itemBonusInput.value) != 0) {
    pendingBonuses[itemBonusSelect.value] = Number(itemBonusInput.value);
    itemBonusInput.value = null;
    }

    renderPendingBonuses();
}

function render() {
    for (const stat of stats) {
        if (!stat.result) continue;
        const output = outputs[stat.id];
        output.textContent = calcTotal(stat);
    }

    renderItems();
    renderValues();

    save();
}

function renderCalcOutput(value){
    calcOutput.textContent = "Result: " + value;
}

function damageCalculator(){
    const str = Number(getTotal("strength"));
    const mle = Number(getTotal("meele"));
    const rng = Number(getTotal("range"));
    const mgc = Number(getTotal("magic"));
    const damage_type =  document.getElementById("damage-type-select").value;
    const dice = Number(document.getElementById("dice_input").value);
    const base = Number(document.getElementById("base_dmg_input").value);
    let crit = document.getElementById("crit_input").checked
    const bonus = Number(document.getElementById("bonus_input").value);
    let output = "None"

    if(crit == true){crit = 0.5;} else {crit = 0;}

    if(damage_type == "melee"){
        output = (base + str + dice + (mle * 2)) * (1 + bonus + crit);
    }
    
    if(damage_type == "ranged"){
        output = (base + str + dice + (rng * 2)) * (1 + bonus + crit);
    }

    if(damage_type == "magic"){
        output = (base + dice + (mgc * 2)) * (1 + bonus);
    }

    renderCalcOutput(output);
}

function renderValues(){
    valueList.replaceChildren();

    for (const group of values){
        const visible = group.stat_values.filter(item => (getTotal(item.id)) !== 0);
        if (visible.length === 0) continue;
        
        const heading = document.createElement("h3");
        heading.className = "basic-sub-title value-group-title";
        heading.textContent = group.label;
        valueList.appendChild(heading);

            for (const value of visible) {
                const row = document.createElement("div");
                row.className = "basic-row value-row";

                row.innerHTML = `
                    <label>${value.label}:</label>
                    <span class="value-span" id="value_${value.id}_result">${getTotal(value.id)}</span>
                `;

                valueList.appendChild(row);
            }

    }

    if (valueList.childElementCount < 2){
        const text = document.createElement("span");
        text.className = "basic-warning basic-highlight-row basic-row";
        text.textContent = "No Values Entered :/";
        valueList.appendChild(text);
    }
}

function renderItems(){
    itemList.replaceChildren();

    renderAdderButton();

    for (const item of items){
                const box = document.createElement("div");
                box.className = "basic-sub-box item-box";
                box.classList.toggle("enabled-item", item.equipped);
                box.classList.toggle("disabled-item", !item.equipped);

                const title = document.createElement("h4");
                title.textContent = `${item.name} (${item.id})`;
                box.appendChild(title);

                if (item.damages.base) {const base = document.createElement("div");
                base.className = "basic-row item-bonus-row";
                base.textContent = "Damage: " + item.damages.base;
                box.appendChild(base);}
                
                if (item.damages.dice) {const dice = document.createElement("div");
                dice.className = "basic-row item-bonus-row";
                dice.textContent = "Dice: " + item.damages.dice;
                box.appendChild(dice);}

                if (Object.values(item.damages).some(v => v)) 
                {const divider = document.createElement("div");
                divider.className = "item-divider";
                box.appendChild(divider);}

                const bonusHtml = Object.entries(item.bonuses)
                    .map(([statId, amount]) => `<div class="basic-row item-bonus-row">${getLabel(statId)}: ${amount}</div>`)
                    .join("");
                box.insertAdjacentHTML("beforeend", bonusHtml);

                if (Object.values(item.bonuses).some(v => v)) 
                {const divider1 = document.createElement("div");
                divider1.className = "item-divider";
                box.appendChild(divider1);}

                //Equip Button
                let buttonBox = document.createElement("div");
                buttonBox.className = "basic-button-row basic-row"
                buttonBox.classList.add(item.equipped ? "unequip-button-row" : "equip-button-row");

                let equipButton = document.createElement("button");
                equipButton.type = "button";
                equipButton.textContent = item.equipped ? "Unequip" : "Equip";

                equipButton.addEventListener("click", () => {
                    item.equipped = !item.equipped;
                    render();
                });

                buttonBox.appendChild(equipButton);
                box.appendChild(buttonBox);

                
                //Remove Button
                buttonBox = document.createElement("div");
                buttonBox.className = "basic-button-row remove-button-row basic-row"

                equipButton = document.createElement("button");
                equipButton.type = "button";
                equipButton.textContent = "Remove";

                equipButton.addEventListener("click", () => {
                    items = items.filter(other => other.id !== item.id);
                    render();
                });

                buttonBox.appendChild(equipButton);
                box.appendChild(buttonBox);


        itemList.appendChild(box);
    }
}

function renderAdderButton(){
                const adder = document.createElement("div");
                adder.className = "basic-sub-box adder-box";

                buttonBox = document.createElement("div");
                buttonBox.className = "basic-button-row adder-button-row basic-row"

                adderButton = document.createElement("button");
                adderButton.type = "button";
                adderButton.textContent = "+";

                adderButton.addEventListener("click", () => {
                    renderAdderEditor();
                });

                buttonBox.appendChild(adderButton);
                adder.appendChild(buttonBox);


                itemList.appendChild(adder);
}

function renderAdderEditor(){
    adderBox = itemList.firstChild;
    adderBox.replaceChildren();

        editorBox = document.createElement("div");
        editorBox.className = "editor-box basic-list";

            nameRow = document.createElement("div");
            nameRow.className = "basic-row editor-row";

                nameLabel = document.createElement("label");
                nameLabel.textContent = "Item Name:";
                nameLabel.htmlFor = "itemNameInput";

                nameInput = document.createElement("input");
                nameInput.type = "text";
                nameInput.placeholder = "Item";
                nameInput.id = "itemNameInput";

            nameRow.appendChild(nameLabel);
            nameRow.appendChild(nameInput);

            damageRow = document.createElement("div");
            damageRow.className = "basic-row editor-row";

                damageLabel = document.createElement("label");
                damageLabel.textContent = "Base Damage:";
                damageLabel.htmlFor = "itemDamageInput";

                damageInput = document.createElement("input");
                damageInput.type = "number";
                damageInput.placeholder = "0";
                damageInput.id = "itemDamageInput";

            damageRow.appendChild(damageLabel);
            damageRow.appendChild(damageInput);

            diceRow = document.createElement("div");
            diceRow.className = "basic-row editor-row";

                diceLabel = document.createElement("label");
                diceLabel.textContent = "Dice:";
                diceLabel.htmlFor = "itemDiceInput";

                diceInput = document.createElement("input");
                diceInput.type = "text";
                diceInput.placeholder = "0";
                diceInput.id = "itemDiceInput";

            diceRow.appendChild(diceLabel);
            diceRow.appendChild(diceInput);

            bonusRow = document.createElement("div");
            bonusRow.className = "basic-row editor-row basic-selector-row";

                bonusLabel = document.createElement("label");
                bonusLabel.textContent = "Bonus:";
                bonusLabel.htmlFor = "itemBonusSelect";

                bonusSelect = document.createElement("select");
                bonusSelect.id = "itemBonusSelect";

                for (group of values) {

                    const optgroup = document.createElement("optgroup");
                    optgroup.label = group.label;

                    for (value of group.stat_values){
                        option = document.createElement("option");
                        option.value = value.id;
                        option.textContent = getLabel(value.id);
                        optgroup.appendChild(option);
                    }

                    bonusSelect.appendChild(optgroup);
                }

                bonusInput = document.createElement("input");
                bonusInput.type = "number";
                bonusInput.placeholder = "0";
                bonusInput.id = "itemBonusInput";

                bonusButton = document.createElement("button");
                bonusButton.id = "itemBonusButton";
                bonusButton.textContent = "+"
                bonusButton.addEventListener("click", () => {
                    addBonusToPending();
                });



            bonusRow.appendChild(bonusLabel);
            bonusRow.appendChild(bonusSelect);
            bonusRow.appendChild(bonusInput);
            bonusRow.appendChild(bonusButton);

            pendingRow = document.createElement("div");
            pendingRow.className = "basic-list pendingBonuses-list";


            buttonRow = document.createElement("div");
            buttonRow.className = "basic-row editor-row basic-button-row";

                buttonInput = document.createElement("button");
                buttonInput.id = "itemCreateButton";
                buttonInput.textContent = "Create Item"
                buttonInput.addEventListener("click", () => {
                    createItem();
                });

            buttonRow.appendChild(buttonInput);

            cancleRow = document.createElement("div");
            cancleRow.className = "basic-row editor-row basic-button-row cancle-button-row";

                cancleInput = document.createElement("button");
                cancleInput.id = "itemCreateCancle";
                cancleInput.textContent = "Cancle"
                cancleInput.addEventListener("click", () => {
                    pendingBonuses = {};
                    render();
                });

            cancleRow.appendChild(cancleInput);


        editorBox.appendChild(nameRow);
        editorBox.appendChild(damageRow);
        editorBox.appendChild(diceRow);
        editorBox.appendChild(bonusRow);
        editorBox.appendChild(pendingRow);
        editorBox.appendChild(buttonRow);
        editorBox.appendChild(cancleRow);
    adderBox.appendChild(editorBox);
}

function renderPendingBonuses(){
    pendingRow.replaceChildren();

    for (const [statId, amount] of Object.entries(pendingBonuses)) {
        const row = document.createElement("div");
        row.className = "basic-row pendingBonus-row";

        const text = document.createElement("span");
        text.textContent = `${getLabel(statId)}: ${amount}`;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "X";

        deleteButton.addEventListener("click", () => {
            delete pendingBonuses[statId];
            renderPendingBonuses();
        });

        row.appendChild(text);
        row.appendChild(deleteButton);
        pendingRow.appendChild(row);
    }
}

function save() {
    const data = {
        version: 1,
        points: points,
        items: items,
        nextItemId: nextItemId,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

function load() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);   
        if (!raw) return;

        const data = JSON.parse(raw);

        Object.assign(points, data.points ?? {});
        items = data.items ?? [];
        nextItemId = data.nextItemId ?? 0;
    } catch (error) {
        console.error("Laden fehlgeschlagen:", error);
    }
}
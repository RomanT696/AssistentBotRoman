const tg = window.Telegram.WebApp;
tg.expand();

// Используем старый IP, так как он все равно понадобится для GET (загрузки)
// Если загрузка не работает из-за порта - ничего страшного, данные подтянутся после сохранения.
const API_URL = "https://78.154.103.22:15992"; 

const userId = tg.initDataUnsafe?.user?.id;
let appData = { schedule: [], main: [], sport: [], habits: [] };
let currentTab = 'schedule';

async function init() {
    if (!userId) {
        document.body.innerHTML = "<h2 style='text-align:center; margin-top:50px;'>Ошибка: Открой через Telegram</h2>";
        return;
    }
    await loadData();
    renderTab();
}

async function loadData() {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 секунды на загрузку
        
        const res = await fetch(`${API_URL}/api/data?user_id=${userId}`, { signal: controller.signal });
        clearTimeout(timeoutId);
        
        if (res.ok) {
            appData = await res.json();
        }
    } catch (e) {
        console.log("Не удалось загрузить данные. Возможно, порт закрыт.");
    }
}

// --- СОХРАНЕНИЕ ЧЕРЕЗ TELEGRAM (sendData) ---
function saveToServer() {
    const dataString = JSON.stringify(appData);
    
    if (dataString.length > 4000) {
        tg.showAlert("Слишком много данных! Удалите часть целей, иначе Telegram не пропустит пакет.");
        return;
    }

    tg.sendData(dataString); 
    // Приложение закроется, а бот получит данные
}

function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    if (event && event.currentTarget) {
        event.currentTarget.classList.add('active');
    }
    renderTab();
}

function renderTab() {
    const content = document.getElementById('app-content');
    content.innerHTML = '';
    const dataArray = appData[currentTab] || [];

    if (currentTab === 'schedule') {
        const days = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
        days.forEach(day => {
            const dayItems = dataArray.filter(item => item.day === day);
            if (dayItems.length > 0) {
                const group = document.createElement('div');
                group.className = 'day-group';
                group.innerHTML = `<div class="day-title">${day}</div>`;
                dayItems.forEach(item => group.appendChild(createCard(item, dataArray.indexOf(item))));
                content.appendChild(group);
            }
        });
    } else {
        dataArray.forEach((item, index) => {
            content.appendChild(createCard(item, index));
        });
    }
}

function createCard(item, index) {
    const div = document.createElement('div');
    div.className = 'card';
    
    const streakHtml = currentTab === 'habits' ? `<div class="streak">${item.streak || 0} 🔥</div>` : '';
    
    div.innerHTML = `
        <div class="card-left">
            <input type="checkbox" ${item.checked ? 'checked' : ''} onchange="toggleCheck(${index})">
            <span class="card-text ${item.checked ? 'done' : ''}">${item.text}</span>
        </div>
        <div style="display:flex; align-items:center;">
            ${streakHtml}
            <button class="btn-delete" onclick="deleteItem(${index})">✕</button>
        </div>
    `;
    return div;
}

function toggleCheck(index) {
    appData[currentTab][index].checked = !appData[currentTab][index].checked;
    renderTab();
}

function deleteItem(index) {
    if (confirm("Удалить эту запись?")) {
        appData[currentTab].splice(index, 1);
        renderTab();
    }
}

function openAddModal() {
    document.getElementById('modal-overlay').classList.remove('hidden');
    document.getElementById('modal-input').value = '';
    
    const daySelect = document.getElementById('modal-day');
    if (currentTab === 'schedule') {
        daySelect.classList.remove('hidden');
        document.getElementById('modal-title').innerText = "Новая задача";
    } else {
        daySelect.classList.add('hidden');
        let title = "Новая цель";
        if (currentTab === 'sport') title = "Новое упражнение";
        if (currentTab === 'habits') title = "Новая привычка";
        document.getElementById('modal-title').innerText = title;
    }
}

function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
}

function saveNewItem() {
    const text = document.getElementById('modal-input').value.trim();
    if (!text) return;

    const newItem = { text: text, checked: false };

    if (currentTab === 'schedule') {
        newItem.day = document.getElementById('modal-day').value;
    } else if (currentTab === 'habits') {
        newItem.streak = 0;
    }

    appData[currentTab].push(newItem);
    closeModal();
    renderTab();
}

init();

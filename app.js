const tg = window.Telegram.WebApp;
tg.expand(); // Разворачиваем на весь экран

// ВСТАВЬ СЮДА СВОЙ URL С WISPBYPE (без слэша на конце)
const API_URL = "https://romantracker.wispbyte.app:15992"; 

const userId = tg.initDataUnsafe?.user?.id;
let appData = { schedule: [], main: [], sport: [], habits: [] };
let currentTab = 'schedule';

// Инициализация
async function init() {
    if (!userId) {
        document.body.innerHTML = "<h2 style='text-align:center; margin-top:50px;'>Ошибка: Открой через Telegram</h2>";
        return;
    }
    await loadData();
    renderTab();
}

// Загрузка данных с сервера
async function loadData() {
    try {
        const res = await fetch(`${API_URL}/api/data?user_id=${userId}`);
        if (res.ok) {
            appData = await res.json();
        }
    } catch (e) {
        tg.showAlert("Ошибка подключения к серверу");
    }
}

// Сохранение данных на сервер
async function saveData() {
    try {
        await fetch(`${API_URL}/api/save`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, data: appData })
        });
    } catch (e) {
        tg.showAlert("Ошибка сохранения");
    }
}

// Переключение вкладок
function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    event.currentTarget.classList.add('active');
    renderTab();
}

// Отрисовка текущей вкладки
function renderTab() {
    const content = document.getElementById('app-content');
    content.innerHTML = '';
    
    const fab = document.getElementById('fab-add');
    const dataArray = appData[currentTab] || [];

    if (currentTab === 'schedule') {
        // Группировка по дням недели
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
        // Обычный список
        dataArray.forEach((item, index) => {
            content.appendChild(createCard(item, index));
        });
    }
}

// Создание карточки цели
function createCard(item, index) {
    const div = document.createElement('div');
    div.className = 'card';
    
    // Для вредных привычек показываем серию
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

// Поставить/снять галочку
function toggleCheck(index) {
    appData[currentTab][index].checked = !appData[currentTab][index].checked;
    saveData();
    renderTab();
}

// Удалить цель
function deleteItem(index) {
    if (confirm("Удалить эту запись?")) {
        appData[currentTab].splice(index, 1);
        saveData();
        renderTab();
    }
}

// --- МОДАЛЬНОЕ ОКНО ---
function openAddModal() {
    document.getElementById('modal-overlay').classList.remove('hidden');
    document.getElementById('modal-input').value = '';
    
    const daySelect = document.getElementById('modal-day');
    if (currentTab === 'schedule') {
        daySelect.classList.remove('hidden');
        document.getElementById('modal-title').innerText = "Новая задача на день";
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

// Сохранить новую запись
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
    saveData();
    closeModal();
    renderTab();
}

// Запуск
init();

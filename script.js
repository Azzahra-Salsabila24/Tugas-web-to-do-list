// Variabel untuk menyimpan todos
let todos = [];
let editingId = null;
let currentFilter = 'all';

// Ambil elemen-elemen menggunakan method document.getElementById()
const form = document.getElementById("itemForm");
const input = document.getElementById("itemInput");
const errorMessage = document.getElementById("errorMessage");
const list = document.getElementById("daftar");
const totalTasks = document.getElementById("totalTasks");
const completedTasks = document.getElementById("completedTasks");
const remainingTasks = document.getElementById("remainingTasks");
const clearCompletedBtn = document.getElementById("clearCompleted");
const clearAllBtn = document.getElementById("clearAll");

// Load data dari storage saat halaman dibuka
document.addEventListener('DOMContentLoaded', function() {
    loadFromStorage();
    setupFilterButtons();
    setupActionButtons();
});

// Tambahkan event listener untuk menangani event submit pada form
form.addEventListener("submit", function(event) {
    event.preventDefault();
    const nilaiInput = input.value.trim();

    if (nilaiInput === "") {
        errorMessage.textContent = "Field tidak boleh kosong";
        input.classList.add("invalid");
        input.classList.remove("valid");
        return;
    }

    errorMessage.textContent = "";
    input.classList.remove("invalid");
    input.classList.add("valid");

    const todo = {
        id: Date.now(),
        text: nilaiInput,
        completed: false,
        createdAt: new Date().toISOString()
    };

    todos.unshift(todo);
    input.value = "";

    setTimeout(() => {
        input.classList.remove("valid");
    }, 1000);

    saveToStorage();
    renderTodos();
    updateStats();
});

// Setup filter buttons
function setupFilterButtons() {
    const filterButtons = document.querySelectorAll('.filter-btn');

    filterButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            filterButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentFilter = this.getAttribute('data-filter');
            renderTodos();
        });
    });
}

// Setup action buttons
function setupActionButtons() {
    clearCompletedBtn.addEventListener('click', function() {
        const completedCount = todos.filter(t => t.completed).length;

        if (completedCount === 0) {
            alert('Tidak ada tugas yang selesai untuk dihapus!');
            return;
        }

        if (confirm(`Yakin ingin menghapus ${completedCount} tugas yang sudah selesai?`)) {
            todos = todos.filter(t => !t.completed);
            saveToStorage();
            renderTodos();
            updateStats();
        }
    });

    clearAllBtn.addEventListener('click', function() {
        if (todos.length === 0) {
            alert('Tidak ada tugas untuk dihapus!');
            return;
        }

        if (confirm(`Yakin ingin menghapus SEMUA (${todos.length}) tugas?`)) {
            todos = [];
            saveToStorage();
            renderTodos();
            updateStats();
        }
    });
}

// Fungsi untuk format tanggal
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return 'Baru saja';
    if (minutes < 60) return `${minutes} menit lalu`;
    if (hours < 24) return `${hours} jam lalu`;
    if (days < 7) return `${days} hari lalu`;

    return date.toLocaleDateString('id-ID', { 
        day: 'numeric', 
        month: 'short', 
        year: 'numeric' 
    });
}

// Fungsi untuk render todos
function renderTodos() {
    list.innerHTML = "";
    let filteredTodos = todos;

    if (currentFilter === 'active') {
        filteredTodos = todos.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filteredTodos = todos.filter(t => t.completed);
    }

    filteredTodos.forEach(todo => {
        const newItem = document.createElement("li");
        if (todo.completed) newItem.classList.add("completed");

        if (editingId === todo.id) {
            newItem.classList.add("edit-mode");
            const editInput = document.createElement("input");
            editInput.type = "text";
            editInput.className = "edit-input";
            editInput.value = todo.text;
            editInput.id = `editInput-${todo.id}`;

            editInput.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') saveEdit(todo.id, editInput.value);
                else if (e.key === 'Escape') cancelEdit();
            });

            const actions = document.createElement("div");
            actions.className = "todo-actions";

            const btnSave = document.createElement("button");
            btnSave.className = "btn-save";
            btnSave.textContent = "💾 Simpan";
            btnSave.onclick = function() {
                saveEdit(todo.id, editInput.value);
            };

            const btnCancel = document.createElement("button");
            btnCancel.className = "btn-cancel";
            btnCancel.textContent = "✖️ Batal";
            btnCancel.onclick = cancelEdit;

            actions.appendChild(btnSave);
            actions.appendChild(btnCancel);
            newItem.appendChild(editInput);
            newItem.appendChild(actions);
        } else {
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "todo-checkbox";
            checkbox.checked = todo.completed;
            checkbox.onchange = function() {
                toggleComplete(todo.id);
            };

            const textContainer = document.createElement("div");
            textContainer.className = "todo-text";
            textContainer.style.flex = "1";

            const text = document.createElement("div");
            text.textContent = todo.text;
            text.onclick = function() {
                toggleComplete(todo.id);
            };

            const dateSpan = document.createElement("div");
            dateSpan.className = "todo-date";
            dateSpan.textContent = formatDate(todo.createdAt);

            textContainer.appendChild(text);
            textContainer.appendChild(dateSpan);

            const actions = document.createElement("div");
            actions.className = "todo-actions";

            const btnEdit = document.createElement("button");
            btnEdit.className = "btn-edit";
            btnEdit.textContent = "✏️ Edit";
            btnEdit.onclick = function() {
                startEdit(todo.id);
            };

            const btnDelete = document.createElement("button");
            btnDelete.className = "btn-delete";
            btnDelete.textContent = "🗑️ Hapus";
            btnDelete.onclick = function() {
                deleteTodo(todo.id);
            };

            actions.appendChild(btnEdit);
            actions.appendChild(btnDelete);

            newItem.appendChild(checkbox);
            newItem.appendChild(textContainer);
            newItem.appendChild(actions);
        }

        list.append(newItem);
    });

    updateStats();
}

// Fungsi untuk update statistik
function updateStats() {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const remaining = total - completed;

    animateValue(totalTasks, parseInt(totalTasks.textContent), total, 300);
    animateValue(completedTasks, parseInt(completedTasks.textContent), completed, 300);
    animateValue(remainingTasks, parseInt(remainingTasks.textContent), remaining, 300);
}

// Fungsi animasi angka
function animateValue(element, start, end, duration) {
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
            current = end;
            clearInterval(timer);
        }
        element.textContent = Math.round(current);
    }, 16);
}

// Toggle complete
function toggleComplete(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        saveToStorage();
        renderTodos();
    }
}

// Hapus todo
function deleteTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (confirm(`Yakin ingin menghapus tugas "${todo.text}"?`)) {
        todos = todos.filter(t => t.id !== id);
        saveToStorage();
        renderTodos();
    }
}

// Mulai edit
function startEdit(id) {
    editingId = id;
    renderTodos();

    setTimeout(() => {
        const editInput = document.getElementById(`editInput-${id}`);
        if (editInput) editInput.focus();
    }, 100);
}

// Simpan hasil edit
function saveEdit(id, newText) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const trimmed = newText.trim();
    if (trimmed === "") {
        alert("Teks tidak boleh kosong!");
        return;
    }

    todo.text = trimmed;
    editingId = null;
    saveToStorage();
    renderTodos();
}

// Batalkan edit
function cancelEdit() {
    editingId = null;
    renderTodos();
}

// Simpan & load dari localStorage
function saveToStorage() {
    localStorage.setItem('todos', JSON.stringify(todos));
}

function loadFromStorage() {
    const stored = localStorage.getItem('todos');
    if (stored) {
        todos = JSON.parse(stored);
    }
    renderTodos();
    updateStats();
}

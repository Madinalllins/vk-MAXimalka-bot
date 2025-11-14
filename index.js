const { VK } = require("vk-io");
const fs = require("fs");
const axios = require("axios");

// ---------- ВСТАВЬ СВОЙ ТОКЕН VK ----------
const vk = new VK({
    token: "f9LHodD0cOJujG-iso8EVk6Kn53SeTQMPtiGrUr4f5vtY6X4JP7H7WmmTpFf3RigNENn5vvRXBkXJrMwjQEZ"
});
// -----------------------------------------

// ---------- ВСТАВЬ СВОЙ ТОКЕН ИИ ----------
const AI_TOKEN = "MDE5YTAyMGQtOTgxYy03NmQ1LWJjMWYtYjBkZGIyMjM5YTA3OmY4NTIwYTFiLWVjOGMtNDc2OC05ZDc1LThlMGMwMWFiZmM3MA==";
// -----------------------------------------

const DATA_FILE = "goals.json";

let userGoals = {};
if (fs.existsSync(DATA_FILE)) {
    userGoals = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}

function saveData() {
    fs.writeFileSync(DATA_FILE, JSON.stringify(userGoals, null, 2));
}

// Функция для запроса ИИ с эмпатичным настроением
async function askAI(prompt) {
    try {
        const response = await axios.post(
            "https://api.openai.com/v1/chat/completions",
            {
                model: "gpt-3.5-turbo",
                messages: [
                    { role: "system", content: "Ты дружелюбный, понимающий психолог, мотиватор и планировщик. Всегда поддерживаешь, даёшь советы мягко и вдохновляюще, выслушиваешь и изредка подбадриваешь мощными цитатами." },
                    { role: "user", content: prompt }
                ],
                max_tokens: 150
            },
            {
                headers: {
                    "Authorization": `Bearer ${AI_TOKEN}`,
                    "Content-Type": "application/json"
                }
            }
        );

        return response.data.choices[0].message.content;
    } catch (err) {
        console.error(err);
        return "Извини,какая-то ошибочка, я сейчас не могу ответить 😔 Попробуй позже.";
    }
}

vk.updates.on("message_new", async (context) => {
    const id = context.peerId;
    const text = context.text.trim();

    if (!userGoals[id]) {
        userGoals[id] = { goal: null, tasks: [], reminders: [] };
    }

    // Приветствие
    if (/^привет|начать/i.test(text)) {
        return context.send(
            "Привет! 🌸 Я твой ИИ-психолог и мотивационный помощник.\n" +
            "Давай вместе достигнем твоих целей! Напиши: `цель: ...` чтобы установить первую цель."
        );
    }

    // Установка цели
    if (/^цель:/i.test(text)) {
        const goal = text.slice(5).trim();
        userGoals[id].goal = goal;
        saveData();
        return context.send(
            `Вау! 🎯 Твоя цель: "${goal}"! Это здорово. Давай разобьём её на маленькие шаги, чтобы было проще действовать. ` +
            `Добавь задачу с помощью команды: \`задача: ...\``
        );
    }

    // Добавление задачи
    if (/^задача:/i.test(text)) {
        const task = text.slice(7).trim();
        userGoals[id].tasks.push({ text: task, done: false });
        saveData();
        return context.send(`Задача "${task}" добавлена! 💪 Маленькие шаги ведут к большим достижениям.`);
    }

    // Просмотр целей
    if (/^мои цели/i.test(text)) {
        const g = userGoals[id];
        if (!g.goal) return context.send("У тебя пока нет цели. Напиши: `цель: ...`, и мы начнём движение вперед )");
        let msg = `🎯 Твоя цель: ${g.goal}\n\n📝 Задачи:\n`;
        if (g.tasks.length === 0) msg += "Пока нет задач. Добавь: `задача: ...` 🌱";
        else g.tasks.forEach((t, i) => {
            msg += `${i + 1}. ${t.done ? "✅" : "🔹"} ${t.text}\n`;
        });
        return context.send(msg);
    }

    // Отметить задачу сделанной
    if (/^сделано /i.test(text)) {
        const number = parseInt(text.split(" ")[1]) - 1;
        if (userGoals[id].tasks[number]) {
            userGoals[id].tasks[number].done = true;
            saveData();
            return context.send("Отлично! 🌟 Ты справился с задачей! Продолжай в том же духе, это прогресс к твоей цели!Помни:Мечта становится целью, когда ты делаешь первый шаг. А цель превращается в реальность, когда идёшь до конца — несмотря на сомнения, страх и усталость.Не важно, как медленно ты движешься.Важно, что ты не остановился.");
        }
        return context.send("Такой задачи нет 😅 Проверь номер и попробуй снова.");
    }

    // Всё остальное отправляем ИИ
    const reply = await askAI(text);
    await context.send(reply);
});

vk.updates.start().catch(console.error);
console.log("ИИ психолог бот запущен! ");

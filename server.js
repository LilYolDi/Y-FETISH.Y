
require('dotenv').config();

const express = require('express');
const multer = require('multer');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'profiles.html'));
});

app.use(express.static(__dirname));

app.get('/robots.txt', (req, res) => {
    res.type('text/plain');
    res.send(
`User-agent: *
Allow: /

Sitemap: https://y-fetish-y.onrender.com/sitemap.xml`
    );
});

// ==========================================
// SUPABASE
// ==========================================

const SUPABASE_URL = 'https://cfdopweyymgwcgfynmbx.supabase.co';

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Не задан SUPABASE_SERVICE_ROLE_KEY в переменных Render');
}

const supabaseAdmin = createClient(
    SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }
);

const supabaseText = createClient(
    'https://cdyuxiicllnfrwssigsr.supabase.co',
    process.env.SUPABASE_TEXT_KEY
);

// ==========================================
// ЗАГРУЗКА ФОТОГРАФИЙ
// ==========================================

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        if (!file.mimetype.startsWith('image/')) {
            return callback(new Error('Разрешены только изображения'));
        }

        callback(null, true);
    }
});

// ==========================================
// ПРОВЕРКА СЕРВЕРА
// ==========================================

app.get('/api', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Y-FETISH работает без регистрации'
    });
});

// ==========================================
// АВТОРИЗАЦИЯ ОТКЛЮЧЕНА
// ==========================================

app.all('/api/auth/register', (req, res) => {
    res.status(410).json({
        success: false,
        message: 'Регистрация отключена'
    });
});

app.all('/api/auth/login', (req, res) => {
    res.status(410).json({
        success: false,
        message: 'Вход отключён'
    });
});

app.all('/api/auth/me', (req, res) => {
    res.status(401).json({
        user: null,
        authenticated: false
    });
});

app.all('/api/auth/logout', (req, res) => {
    res.json({
        success: true,
        message: 'Авторизация отключена'
    });
});

app.all('/api/my-ads', (req, res) => {
    res.status(410).json({
        error: 'Личный кабинет отключён'
    });
});

// ==========================================
// ОБЪЯВЛЕНИЯ
// ==========================================

// Получить все анкеты
app.get('/api/ads', async (req, res) => {
    try {
        const { data, error } = await supabaseAdmin
            .from('ads')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Ошибка Supabase:', error);

            return res.status(500).json({
                error: error.message,
                code: error.code
            });
        }

        res.json(data);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: error.message
        });
    }
});

// ==========================================
// ПУБЛИКАЦИЯ БЕЗ РЕГИСТРАЦИИ
// ==========================================

app.post('/api/ads', upload.single('photo'), async (req, res) => {
    let uploadedFileName = null;

    try {
        const {
            title,
            description,
            city,
            telegram,
            channel
        } = req.body;

        if (
            !title?.trim() ||
            !description?.trim() ||
            !city?.trim()
        ) {
            return res.status(400).json({
                error: 'Заполни имя, описание и город'
            });
        }

        let photoUrl = null;

        // Загрузка фотографии
        if (req.file) {
            const extension =
                path.extname(req.file.originalname).toLowerCase() || '.jpg';

            const fileName =
                Date.now() + '-' +
                Math.random().toString(36).slice(2) +
                extension;

            const { error: uploadError } = await supabaseAdmin
                .storage
                .from('ads-photos')
                .upload(fileName, req.file.buffer, {
                    contentType: req.file.mimetype,
                    upsert: false
                });

            if (uploadError) {
                console.error('Ошибка загрузки фото:', uploadError);

                return res.status(500).json({
                    error: uploadError.message
                });
            }

            uploadedFileName = fileName;

            const { data: publicUrlData } = supabaseAdmin
                .storage
                .from('ads-photos')
                .getPublicUrl(fileName);

            photoUrl = publicUrlData.publicUrl;
        }

        // Сохраняем анкету без пользователя
        const { data, error } = await supabaseAdmin
            .from('ads')
            .insert([
                {
                    title: title.trim(),
                    description: description.trim(),
                    city: city.trim(),
                    telegram: telegram?.trim() || null,
                    channel: channel?.trim() || null,
                    photo: photoUrl,
                    user_id: null
                }
            ])
            .select()
            .single();

        if (error) {
            console.error('Ошибка Supabase:', error);

            if (uploadedFileName) {
                await supabaseAdmin
                    .storage
                    .from('ads-photos')
                    .remove([uploadedFileName]);
            }

            return res.status(500).json({
                error: error.message,
                code: error.code
            });
        }

        res.status(201).json({
            success: true,
            message: 'Анкета опубликована!',
            ad: data
        });

    } catch (error) {
        console.error('Ошибка публикации:', error);

        if (uploadedFileName) {
            await supabaseAdmin
                .storage
                .from('ads-photos')
                .remove([uploadedFileName]);
        }

        res.status(500).json({
            error: error.message
        });
    }
});

// ==========================================
// УДАЛЕНИЕ АНКЕТ
// ==========================================

// Удаление через личный кабинет отключено.
// Нельзя разрешать любому посетителю удалять чужие анкеты.

app.delete('/api/ads/:id', (req, res) => {
    res.status(410).json({
        error: 'Удаление через аккаунт отключено'
    });
});

// ==========================================
// ТЕКСТОВЫЕ АНКЕТЫ
// ==========================================

// Получить текстовые анкеты
app.get('/api/text-ads', async (req, res) => {
    try {
        const { data, error } = await supabaseText
            .from('text_profiles')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Ошибка Supabase text_profiles:', error);

            return res.status(500).json({
                error: error.message,
                code: error.code
            });
        }

        res.json(data);

    } catch (error) {
        console.error('Ошибка:', error);

        res.status(500).json({
            error: error.message
        });
    }
});

// Создать текстовую анкету без регистрации
app.post('/api/text-ads', async (req, res) => {
    try {
        const {
            title,
            type,
            city,
            description,
            telegram
        } = req.body;

        if (!title || !type || !city || !description) {
            return res.status(400).json({
                error: 'Заполни название, кто ты, город и текст анкеты'
            });
        }

        if (type !== 'Госпожа' && type !== 'Раб') {
            return res.status(400).json({
                error: 'Неверно выбран тип анкеты'
            });
        }

        const { data, error } = await supabaseText
            .from('text_profiles')
            .insert([
                {
                    title: title.trim(),
                    type: type,
                    city: city.trim(),
                    description: description.trim(),
                    telegram: telegram ? telegram.trim() : null
                }
            ])
            .select()
            .single();

        if (error) {
            console.error('Ошибка Supabase text_profiles:', error);

            return res.status(500).json({
                error: error.message,
                code: error.code
            });
        }

        res.status(201).json({
            success: true,
            message: 'Текстовая анкета опубликована!',
            ad: data
        });

    } catch (error) {
        console.error('Ошибка создания текстовой анкеты:', error);

        res.status(500).json({
            error: error.message
        });
    }
});

// ==========================================
// ОБРАБОТКА ОШИБОК ЗАГРУЗКИ
// ==========================================

app.use((error, req, res, next) => {
    console.error('Ошибка запроса:', error);

    if (error instanceof multer.MulterError) {
        return res.status(400).json({
            error: 'Ошибка загрузки файла. Максимальный размер фото — 10 МБ.'
        });
    }

    res.status(400).json({
        error: error.message || 'Ошибка запроса'
    });
});

// ==========================================
// ЗАПУСК СЕРВЕРА
// ==========================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Y-FETISH запущен на порту ${PORT}`);
});

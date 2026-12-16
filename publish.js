
document.addEventListener('DOMContentLoaded', () => {

    const form = document.getElementById('adForm');
    const button = document.getElementById('submitButton');
    const message = document.getElementById('message');

    const photoInput = document.getElementById('photo');
    const preview = document.getElementById('preview');

    if (!form || !button || !message) {
        console.error('Не найдены элементы формы публикации');
        return;
    }

    // =====================================
    // ПРЕДПРОСМОТР ФОТОГРАФИИ
    // =====================================

    let previewUrl = null;

    photoInput.addEventListener('change', () => {

        const file = photoInput.files[0];

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }

        if (!file) {
            preview.style.display = 'none';
            preview.src = '';
            return;
        }

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowedTypes.includes(file.type)) {
            message.textContent = 'Разрешены только JPG, PNG и WebP.';
            photoInput.value = '';
            preview.style.display = 'none';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            message.textContent = 'Размер фотографии не должен превышать 5 МБ.';
            photoInput.value = '';
            preview.style.display = 'none';
            return;
        }

        previewUrl = URL.createObjectURL(file);
        preview.src = previewUrl;
        preview.style.display = 'block';

        message.textContent = '';
    });

    // =====================================
    // ПУБЛИКАЦИЯ БЕЗ РЕГИСТРАЦИИ
    // =====================================

    form.addEventListener('submit', async (event) => {

        event.preventDefault();

        message.textContent = '';

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const title = document.getElementById('title').value.trim();
        const description = document.getElementById('description').value.trim();
        const city = document.getElementById('city').value.trim();
        const telegram = document.getElementById('telegram').value.trim();
        const channel = document.getElementById('channel').value.trim();

        if (!title || !description || !city || !telegram) {
            message.textContent = 'Заполните все обязательные поля.';
            return;
        }

        const formData = new FormData();

        formData.append('title', title);
        formData.append('description', description);
        formData.append('city', city);
        formData.append('telegram', telegram);
        formData.append('channel', channel);

        if (photoInput.files[0]) {
            formData.append('photo', photoInput.files[0]);
        }

        button.disabled = true;
        button.textContent = 'Публикуем...';

        try {

            const response = await fetch('/api/ads', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || 'Не удалось опубликовать объявление.'
                );
            }

            message.textContent = 'Объявление успешно опубликовано!';

            message.style.color = 'green';

            form.reset();

            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
                previewUrl = null;
            }

            preview.src = '';
            preview.style.display = 'none';

        } catch (error) {

            console.error('Ошибка публикации:', error);

            message.textContent = 'Ошибка: ' + error.message;
            message.style.color = 'red';

        } finally {

            button.disabled = false;
            button.textContent = 'Опубликовать';

        }

    });

});

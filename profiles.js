
document.addEventListener("DOMContentLoaded", function () {
    const country = document.getElementById("country");
    const city = document.getElementById("city");
    const goal = document.getElementById("goal");

    const searchButton = document.getElementById("searchButton");
    const resetButton = document.getElementById("resetButton");

    const count = document.getElementById("count");
    const empty = document.getElementById("empty");

    const cities = {
        "Украина": [
            "Киев",
            "Одесса",
            "Львов",
            "Ивано-Франковск",
            "Днепр",
            "Харьков",
            "Запорожье"
        ],
        "Россия": [
            "Москва",
            "Санкт-Петербург",
            "Казань",
            "Екатеринбург",
            "Новосибирск"
        ]
    };

    function getCards() {
        return Array.from(document.querySelectorAll(".profile-card"));
    }

    function getCardCountry(card) {
        if (card.dataset.country) {
            return card.dataset.country;
        }

        const cardCity = card.dataset.city;

        if (cardCity && cities["Украина"].includes(cardCity)) {
            return "Украина";
        }

        if (cardCity && cities["Россия"].includes(cardCity)) {
            return "Россия";
        }

        return "";
    }

    function updateCount() {
        const visibleCards = getCards().filter(function (card) {
            return card.style.display !== "none";
        });

        if (count) {
            count.textContent = visibleCards.length;
        }

        if (empty) {
            empty.classList.toggle("hidden", visibleCards.length !== 0);
        }
    }

    function updateCities() {
        if (!country || !city) return;

        const selectedCountry = country.value;

        city.innerHTML = '<option value="all">Все города</option>';

        let cityList = [];

        if (selectedCountry === "all") {
            cityList = [
                ...cities["Украина"],
                ...cities["Россия"]
            ];
        } else if (cities[selectedCountry]) {
            cityList = cities[selectedCountry];
        }

        cityList.forEach(function (cityName) {
            const option = document.createElement("option");
            option.value = cityName;
            option.textContent = cityName;
            city.appendChild(option);
        });
    }

    function searchProfiles() {
        if (!country || !city || !goal) return;

        const selectedCountry = country.value;
        const selectedCity = city.value;
        const selectedGoal = goal.value;

        const cards = getCards();

        cards.forEach(function (card) {
            const cardCountry = getCardCountry(card);
            const cardCity = card.dataset.city || "";
            const cardGoal = card.dataset.goal || "";

            const countryMatch =
                selectedCountry === "all" ||
                cardCountry === selectedCountry ||
                (!cardCountry && selectedCity === "all" && selectedGoal === "all");

            const cityMatch =
                selectedCity === "all" ||
                cardCity === selectedCity;

            // Если у карточки нет данных о цели,
            // не скрываем её только из-за этого фильтра.
            const goalMatch =
                selectedGoal === "all" ||
                !cardGoal ||
                cardGoal === selectedGoal;

            card.style.display =
                countryMatch && cityMatch && goalMatch ? "" : "none";
        });

        updateCount();
    }

    if (country) {
        country.addEventListener("change", function () {
            updateCities();

            if (city) {
                city.value = "all";
            }
        });
    }

    if (searchButton) {
        searchButton.addEventListener("click", searchProfiles);
    }

    if (resetButton) {
        resetButton.addEventListener("click", function () {
            if (country) country.value = "all";

            updateCities();

            if (city) city.value = "all";
            if (goal) goal.value = "all";

            getCards().forEach(function (card) {
                card.style.display = "";
            });

            updateCount();
        });
    }

    // Боковое меню
    const menuButton = document.getElementById("menuButton");
    const closeMenu = document.getElementById("closeMenu");
    const sideMenu = document.getElementById("sideMenu");
    const menuOverlay = document.getElementById("menuOverlay");

    function openMenu() {
        if (sideMenu) sideMenu.classList.add("active");
        if (menuOverlay) menuOverlay.classList.add("active");
    }

    function closeSideMenu() {
        if (sideMenu) sideMenu.classList.remove("active");
        if (menuOverlay) menuOverlay.classList.remove("active");
    }

    if (menuButton) {
        menuButton.addEventListener("click", openMenu);
    }

    if (closeMenu) {
        closeMenu.addEventListener("click", closeSideMenu);
    }

    if (menuOverlay) {
        menuOverlay.addEventListener("click", closeSideMenu);
    }

    // Начальная загрузка
    updateCities();
    updateCount();

    // Обновляем счётчик, когда на страницу добавляются новые анкеты
    const profilesContainer = document.getElementById("normalProfiles");

    if (profilesContainer) {
        const observer = new MutationObserver(function () {
            updateCount();
        });

        observer.observe(profilesContainer, {
            childList: true,
            subtree: true
        });
    }
});

// 1. CONNECT TO THE SEARCH FORM

const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const searchType = document.getElementById("search-type");
const resultsContainer = document.getElementById("results-container");
const statusMessage = document.getElementById("status-message");
const searchButton = searchForm.querySelector('button[type="submit"]');


// 2. THEMEALDB API ADDRESS

const API_BASE = "https://www.themealdb.com/api/json/v1/1";


// 3. LISTEN FOR A SEARCH

searchForm.addEventListener("submit", async function(event) {

    // Prevent the page from refreshing
    event.preventDefault();

    // Get what the user typed
    const searchTerm = searchInput.value.trim();

    // Check if the search box is empty
    if (searchTerm === "") {
        statusMessage.textContent = "Please enter a food name or ingredient.";
        resultsContainer.innerHTML = "";
        return;
    }

    // Show loading message
    statusMessage.textContent = "Searching for delicious recipes...";
    resultsContainer.innerHTML = "";

    // Disable button while searching
    searchButton.disabled = true;
    searchButton.textContent = "Searching...";
    try {

// Check which search option the user selected
        if (searchType.value === "name") {
            await searchByName(searchTerm);
        } else {
            await searchByIngredient(searchTerm);
        }
    } catch (error) {
        console.error("Search Error:", error);
        statusMessage.textContent =
            "Something went wrong. Please check your internet connection and try again.";
    } finally {

    // Enable the button again
        searchButton.disabled = false;
        searchButton.textContent = "Search";
    }

});

// 4. SEARCH FOR MEALS BY NAME
async function searchByName(searchTerm) {
    const url = `${API_BASE}/search.php?s=${encodeURIComponent(searchTerm)}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error("Unable to retrieve meal information.");
    }
    const data = await response.json();
    const meals = data.meals || [];
    if (meals.length === 0) {
        statusMessage.textContent =
            `No meals found for "${searchTerm}". Try another search.`;
        return;
    }
    displayMeals(meals);
}


// 5. SEARCH FOR MEALS BY INGREDIENT
async function searchByIngredient(searchTerm) {
    const url = `${API_BASE}/filter.php?i=${encodeURIComponent(searchTerm)}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error("Unable to retrieve ingredient information.");
    }
    const data = await response.json();
    const meals = data.meals || [];
    if (meals.length === 0) {
        statusMessage.textContent =
            `No recipes found using "${searchTerm}". Try another ingredient.`;
        return;
    }

// Get full recipe information for each meal
// The ingredient filter only returns basic information
    const selectedMeals = meals.slice(0, 8);
    const detailedMeals = await Promise.all(
        selectedMeals.map(async function(meal) {
            const detailResponse = await fetch(
                `${API_BASE}/lookup.php?i=${encodeURIComponent(meal.idMeal)}`
            );
            if (!detailResponse.ok) {
                throw new Error("Unable to retrieve recipe details.");
            }
            const detailData = await detailResponse.json();
            return detailData.meals ? detailData.meals[0] : null;
        })
    );
    const validMeals = detailedMeals.filter(function(meal) {
        return meal !== null;
    });
    if (validMeals.length === 0) {
        statusMessage.textContent =
            "We found some meals, but couldn't retrieve their recipe details.";
        return;
    }
    displayMeals(validMeals);
}
// 6. DISPLAY MEALS ON THE WEBPAGE
function displayMeals(meals) {
    resultsContainer.innerHTML = "";
    statusMessage.textContent =
        `Found ${meals.length} recipe(s). Explore your results below!`;
    meals.forEach(function(meal) {

        // Collect the meal ingredients and measurements
        const ingredients = [];
        for (let i = 1; i <= 20; i++) {
            const ingredient = meal[`strIngredient${i}`];
            const measure = meal[`strMeasure${i}`];
            if (ingredient && ingredient.trim() !== "") {
                ingredients.push(
                    `${escapeHTML(measure || "")} ${escapeHTML(ingredient)}`
                );
            }
        }
        // Create a card for each meal
        const mealCard = document.createElement("div");
        mealCard.className = "col-md-6 col-lg-4";
        mealCard.innerHTML = `
            <div class="brew-card h-100">
                <img
                    src="${escapeHTML(meal.strMealThumb || "")}"
                    alt="${escapeHTML(meal.strMeal)}"
                    class="img-fluid rounded mb-3"
                    style="width: 100%; height: 220px; object-fit: cover;"
                >
                <h3 class="h4">${escapeHTML(meal.strMeal)}</h3>
                <p class="text-muted mb-2">
                    ${escapeHTML(meal.strCategory || "Recipe")}

                    ${meal.strArea ? " | " + escapeHTML(meal.strArea) : ""}
                </p>
                <details class="mt-3">
                    <summary class="fw-bold">
                        View Recipe Details
                    </summary>
                    <div class="mt-3">

                        <h4 class="h6">Ingredients</h4>

                        <ul>
                            ${ingredients.map(item => `<li>${item}</li>`).join("")}
                        </ul>

                        <h4 class="h6 mt-3">Instructions</h4>

                        <p>${escapeHTML(meal.strInstructions || "Instructions unavailable.")}</p>

                    </div>
                </details>
            </div>
        `;
        resultsContainer.appendChild(mealCard);
    });
}

// 7. PROTECT THE PAGE WHEN DISPLAYING API DATA
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(character) {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };
        return characters[character];
    });
}

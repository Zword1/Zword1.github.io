document.addEventListener("DOMContentLoaded", () => {
    console.log("Script Loaded");

    // Detect system theme on first visit
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

    if (!localStorage.getItem("theme")) {
        document.documentElement.setAttribute("data-theme", prefersDark ? "dark" : "light");
    }

    
    const API_BASE = "https://your-secure-api.com/api";
    const startButton = document.getElementById("startGiving");
    const paymentContainer = document.getElementById("payment-container");
    const paymentForm = document.getElementById("paymentForm");
    const emailInput = document.getElementById("email");
    //const letterCountDisplay = document.getElementById("letterCount");
    const letterCountDisplay = updateSplitFlapCounter(count);
    const cardErrors = document.getElementById("card-errors");
    
    // Light and Dark themes
    const themeToggleBtn = document.getElementById("themeToggle");

    const toggleTheme = () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";

    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);

    card.update({ style: getStripeStyle() });
       
    // Update icon
    themeToggleBtn.textContent = next === "dark" ? "☀️" : "🌙";
    };

    themeToggleBtn.addEventListener("click", toggleTheme);

    // Load saved theme
    const savedTheme = localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);

    // Set correct icon on load
    themeToggleBtn.textContent = savedTheme === "dark" ? "☀️" : "🌙";

    const header = document.getElementById("siteHeader");

    function updateThemeTogglePosition() {
        if (!header || !themeToggleBtn) return;

        const headerHeight = header.offsetHeight;
        const scrollY = window.scrollY;

        const startTop = headerHeight + 10; // below header
        const endTop = 12; // final top-right position
        const maxScroll = 120; // scroll distance for full transition

        const t = Math.min(scrollY / maxScroll, 1);
        const currentTop = startTop - (startTop - endTop) * t;

        themeToggleBtn.style.top = `${currentTop}px`;
    }

    // Run once on load
    updateThemeTogglePosition();

    // Update on scroll
    window.addEventListener("scroll", updateThemeTogglePosition);

    // Update on resize
    window.addEventListener("resize", updateThemeTogglePosition);


    let stripe = Stripe("your-publishable-key");
    let elements = stripe.elements();
    const getStripeStyle = () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";

    return {
        base: {
            color: isDark ? "#ffffff" : "#000000",
            fontSize: "16px",
            "::placeholder": {
                color: isDark ? "#aaaaaa" : "#888888"
        },
            caretColor: isDark ? "#ffffff" : "#000000"
        },
        invalid: {
            color: "#ff5252"
        }
    };
    };

    let card = elements.create("card", { style: getStripeStyle() });
    card.mount("#card-element");

    card.mount("#card-element");

    // Show payment form
    startButton.addEventListener("click", () => {
        paymentContainer.style.display = "block";
        paymentContainer.scrollIntoView({ behavior: "smooth" });
    });

    // Fetch letter count
    async function fetchLetterCount() {
        try {
            const response = await fetch(`${API_BASE}/letters/count`);
            const data = await response.json();
            letterCountDisplay.textContent = data.count;
        } catch (error) {
            console.error("Failed to fetch letter count", error);
        }
    }

// Letter Counter Animation     
let previousCounterValue = null;

function updateSplitFlapCounter(newValue) {
    const counter = document.getElementById("letterCounter");

    if (!counter) return;

    const newNumber = Math.max(
        0,
        Math.floor(Number(newValue) || 0)
    ).toString();

    const oldNumber = previousCounterValue;

    // Set the initial display without animation
    if (oldNumber === null) {
        counter.innerHTML = "";

        for (const digit of newNumber) {
            const span = document.createElement("span");
            span.className = "flap-digit";
            span.textContent = digit;
            counter.appendChild(span);
        }

        previousCounterValue = newNumber;
        counter.setAttribute("aria-label", newNumber);
        return;
    }

    const oldDigits = oldNumber.split("");
    const newDigits = newNumber.split("");

    // Rebuild if the number gains or loses a digit
    if (oldDigits.length !== newDigits.length) {
        counter.innerHTML = "";

        for (const digit of newDigits) {
            const span = document.createElement("span");
            span.className = "flap-digit";
            span.textContent = digit;
            counter.appendChild(span);
        }

        previousCounterValue = newNumber;
        counter.setAttribute("aria-label", newNumber);
        return;
    }

    const digitElements = counter.querySelectorAll(".flap-digit");

    newDigits.forEach((digit, index) => {
        if (oldDigits[index] !== digit) {
            const element = digitElements[index];

            element.textContent = digit;
            element.classList.remove("flipping");

            // Restart animation
            void element.offsetWidth;

            element.classList.add("flipping");

            element.addEventListener("animationend", () => {
                element.classList.remove("flipping");
            }, { once: true });
        }
    });

    previousCounterValue = newNumber;
    counter.setAttribute("aria-label", newNumber);
}


    // Submit payment form
    paymentForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = emailInput.value;

        try {
            const response = await fetch(`${API_BASE}/create-payment-intent`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email })
            });

            const { clientSecret } = await response.json();

            const { paymentIntent, error } = await stripe.confirmCardPayment(clientSecret, {
                payment_method: {
                    card: card,
                    billing_details: { email }
                }
            });

            if (error) {
                cardErrors.textContent = "There was an issue with your payment.";
            } else if (paymentIntent.status === "succeeded") {
                alert("Thank you for your GivingGram! Your letter will be delivered soon.");
                fetchLetterCount();
                paymentContainer.style.display = "none";
            }
        } catch (error) {
            console.error("Payment failed", error);
        }
    });

    // Load on page ready
    fetchLetterCount();
});

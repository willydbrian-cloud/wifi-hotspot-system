const feedback = document.getElementById("statusFeedback");
const pinCodeField = document.getElementById("pinCodeField");
const instructionsBox = document.getElementById("paymentInstructions");
const displayAmount = document.getElementById("displayAmount");
const stepAmount = document.getElementById("stepAmount");

function getQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
}

const clientMacAddress = getQueryParam("mac") || "00:11:22:33:44:55";

function selectPackage(packageName, price) {
    document.querySelectorAll('.pkg-card').forEach(card => card.classList.remove('selected-card'));
    event.currentTarget.classList.add('selected-card');

    displayAmount.innerText = price;
    stepAmount.innerText = price;
    instructionsBox.style.display = "block";
    
    feedback.style.color = "#38bdf8";
    feedback.innerText = `Selected ${packageName}. Pay KSH ${price} to receive your 6-digit access PIN.`;
}

async function checkCurrentStatus() {
    try {
        const response = await fetch(`/api/status/${clientMacAddress}`);
        const status = await response.json();
        if (status.active) {
            feedback.style.color = "#00ff66";
            feedback.innerHTML = `✅ Device Already Active!<br>Plan: ${status.package}<br>Expires: ${new Date(status.expiry).toLocaleString()}`;
        }
    } catch (e) { console.error(e); }
}

async function submitActivationPIN() {
    const pin = pinCodeField.value.trim();
    if (!pin || pin.length < 4) {
        feedback.style.color = "#ff4444";
        feedback.innerText = "Please enter a valid numerical activation PIN.";
        return;
    }

    feedback.style.color = "#e2e8f0";
    feedback.innerText = "Authenticating code allocation privileges...";

    try {
        const response = await fetch("/api/verify-pin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pinCode: pin, macAddress: clientMacAddress })
        });
        const data = await response.json();

        if (data.success) {
            feedback.style.color = "#00ff66";
            feedback.innerHTML = `🎉 <strong>Connection Authorized!</strong><br>${data.message}`;
            pinCodeField.value = "";
            instructionsBox.style.display = "none";
        } else {
            feedback.style.color = "#ff4444";
            feedback.innerText = data.error;
        }
    } catch (err) {
        feedback.style.color = "#ff4444";
        feedback.innerText = "Error reaching hotspot system router engine.";
    }
}

checkCurrentStatus();
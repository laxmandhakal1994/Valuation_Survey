/**
 * COMPREHENSIVE PROPERTY VALUATION FORM ENGINE
 * Features: Multi-step, Auto-header mapping, Index-based prefill, 
 * Validation with focus, and Offline LocalStorage queue.
 */

document.addEventListener("DOMContentLoaded", () => {
    // --- 1. ELEMENT SELECTORS ---
    const form = document.getElementById("propertyForm");
    const sections = document.querySelectorAll(".form-section");
    const nextBtns = document.querySelectorAll(".next-btn");
    const prevBtns = document.querySelectorAll(".prev-btn");
    const successMsg = document.getElementById("successMsg");
    const scriptURL = 'https://script.google.com/macros/s/AKfycbwhNzo6DK8Rmo8yc0-ewRSp_5JCNYdqACsqrVHDKPDroTPPMdTmFmNiLHOz8lXWH2OR/exec'; // Replace with your /exec URL
    let currentStep = 0;

    // --- 2. PREVIEW LOGIC ---
    // Generates a clean summary table for the final review step
    const showPreview = () => {
        const previewContainer = document.getElementById("preview-content");
        if (!previewContainer) return;

        const formData = new FormData(form);
        let html = '<table style="width:100%; border-collapse: collapse; font-size: 14px; background: #fff;">';
        
        formData.forEach((value, key) => {
            if (value.trim() !== "") {
                const label = key.replace('[]', '').replace(/([A-Z])/g, ' $1').trim();
                html += `
                    <tr style="border-bottom: 1px solid #eee;">
                        <td style="padding: 10px; font-weight: bold; color: #555; width: 40%; text-transform: capitalize;">${label}:</td>
                        <td style="padding: 10px; color: #333;">${value}</td>
                    </tr>`;
            }
        });
        html += '</table>';
        previewContainer.innerHTML = html;
    };

    // --- 3. DYNAMIC FIELD MANAGEMENT (CLONING & PREFILL) ---
    window.addFields = function(containerId, maxItems, btnId, labelText) {
        const container = document.getElementById(containerId);
        const entries = container.querySelectorAll(".entry");
        
        if (entries.length < maxItems) {
            const firstEntry = entries[0];
            const clone = firstEntry.cloneNode(true);
            const newIndex = entries.length + 1;

            clone.querySelector(".item-number").innerText = `${labelText} ${newIndex}`;
            
            const targetInputs = clone.querySelectorAll("input");
            targetInputs.forEach(input => {
                input.value = "";
                input.style.borderColor = "#ddd";
                if (input.type !== 'date') attachAutocomplete(input);
            });

            const oldControls = clone.querySelector(".dynamic-controls");
            if (oldControls) oldControls.remove();

            // Create Control Bar
            const controlBar = document.createElement("div");
            controlBar.className = "dynamic-controls";
            controlBar.style = "display: flex; justify-content: space-between; align-items: center; background: #f8f9fa; padding: 10px; margin: 10px 0; border-radius: 4px; border: 1px solid #dee2e6;";

            // Prefill Checkbox (Mapping values by index)
            const cbLabel = document.createElement("label");
            cbLabel.style = "cursor: pointer; font-size: 13px; font-weight: bold; color: #007bff; display: flex; align-items: center;";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.style = "margin-right: 8px; width: 18px; height: 18px;";
            
            cb.onchange = function() {
                if (this.checked) {
                    const sourceInputs = firstEntry.querySelectorAll("input");
                    sourceInputs.forEach((src, idx) => {
                        if (targetInputs[idx]) targetInputs[idx].value = src.value;
                    });
                }
            };
            cbLabel.appendChild(cb);
            cbLabel.append(`Copy from ${labelText} 1`);

            // Remove Button
            const rmBtn = document.createElement("button");
            rmBtn.type = "button";
            rmBtn.innerText = "Remove";
            rmBtn.style = "background: #dc3545; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px;";
            rmBtn.onclick = () => {
                clone.remove();
                document.getElementById(btnId).style.display = "block";
                reorderLabels(container, labelText);
            };

            controlBar.appendChild(cbLabel);
            controlBar.appendChild(rmBtn);
            clone.querySelector(".entry-header").after(controlBar);
            container.appendChild(clone);
        }
    };

    function reorderLabels(container, labelText) {
        container.querySelectorAll(".entry").forEach((entry, idx) => {
            entry.querySelector(".item-number").innerText = `${labelText} ${idx + 1}`;
        });
    }

    // --- 4. AUTOFILL SUGGESTIONS ---
    function attachAutocomplete(input) {
        if (input.type === 'date') return;
        const key = input.name.replace('[]', '');
        input.setAttribute("list", `hist-${key}`);
        input.addEventListener("change", (e) => {
            let history = JSON.parse(localStorage.getItem("form_history") || "{}");
            if (!history[key]) history[key] = [];
            if (e.target.value.trim() && !history[key].includes(e.target.value)) {
                history[key].push(e.target.value);
                localStorage.setItem("form_history", JSON.stringify(history));
                updateDatalists();
            }
        });
    }

    function updateDatalists() {
        const history = JSON.parse(localStorage.getItem("form_history") || "{}");
        Object.keys(history).forEach(key => {
            let dl = document.getElementById(`hist-${key}`);
            if (!dl) {
                dl = document.createElement("datalist");
                dl.id = `hist-${key}`;
                document.body.appendChild(dl);
            }
            dl.innerHTML = history[key].map(v => `<option value="${v}">`).join("");
        });
    }

    // --- 5. VALIDATION WITH FOCUS ---
    const validateStep = () => {
        const currentSection = sections[currentStep];
        const requiredFields = currentSection.querySelectorAll("input[required]");
        let isValid = true;
        let firstError = null;

        requiredFields.forEach(field => {
            if (!field.value.trim()) {
                field.style.borderColor = "#dc3545";
                field.style.backgroundColor = "#fff5f5";
                isValid = false;
                if (!firstError) firstError = field;
            } else {
                field.style.borderColor = "#ddd";
                field.style.backgroundColor = "#fff";
            }
        });

        if (!isValid && firstError) firstError.focus();
        return isValid;
    };

    // --- 6. NAVIGATION ---
    nextBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            if (validateStep()) {
                sections[currentStep].classList.remove("active");
                currentStep++;
                if (sections[currentStep].id === "section-preview") showPreview();
                sections[currentStep].classList.add("active");
                window.scrollTo(0, 0);
            }
        });
    });

    prevBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            sections[currentStep].classList.remove("active");
            currentStep--;
            sections[currentStep].classList.add("active");
            window.scrollTo(0, 0);
        });
    });

    // --- 7. SUBMISSION & SEPARATE COLUMN MAPPING ---
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!validateStep()) return;

        const submitBtn = document.getElementById("mainSubmit");
        submitBtn.disabled = true;
        submitBtn.innerText = "Sending Data...";

        // Construct payload for separate columns (e.g. OwnerName_1, OwnerName_2)
        const payload = {};
        
        // Map Single Fields
        form.querySelectorAll('input:not([name*="[]"])').forEach(input => {
            payload[input.name] = input.value;
        });

        // Map Dynamic Array Fields to Indexed Columns
        const containers = ['survey-container', 'owner-container'];
        containers.forEach(id => {
            const container = document.getElementById(id);
            if (!container) return;
            container.querySelectorAll('.entry').forEach((entry, idx) => {
                entry.querySelectorAll('input[name*="[]"]').forEach(input => {
                    const colName = `${input.name.replace('[]', '')}_${idx + 1}`;
                    payload[colName] = input.value;
                });
            });
        });

        // Online/Offline Logic
        if (navigator.onLine) {
            try {
                // Fetch to Google Apps Script
                const response = await fetch(scriptURL, {
                    method: 'POST',
                    mode: 'no-cors', // Essential for Google Apps Script CORS
                    cache: 'no-cache',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                showFinalSuccess();
            } catch (error) {
                console.error("Online sub failed, saving offline", error);
                saveOffline(payload);
            }
        } else {
            saveOffline(payload);
        }
    });

    function saveOffline(data) {
        let queue = JSON.parse(localStorage.getItem("offline_submissions") || "[]");
        queue.push({ timestamp: new Date().toLocaleString(), content: data });
        localStorage.setItem("offline_submissions", JSON.stringify(queue));
        
        form.style.display = "none";
        successMsg.innerHTML = `
            <div style="text-align:center; padding:20px;">
                <h2 style="color:#f39c12;">Saved Offline!</h2>
                <p>No internet connection. Your data is stored on this device.</p>
                <p><strong>Remember to sync when you are back online.</strong></p>
            </div>`;
        successMsg.style.display = "block";
    }

    function showFinalSuccess() {
        form.style.display = "none";
        successMsg.style.display = "block";
        window.scrollTo(0, 0);
    }

    // --- 8. INITIALIZATION ---
    document.querySelectorAll("input").forEach(attachAutocomplete);
    updateDatalists();
});
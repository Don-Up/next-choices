"use client";

import { useEffect, useRef } from "react";
import Prism from "prismjs";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-css";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-json";

export default function OptionsClient() {
    const contentRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const defaultVoiceName =
            localStorage.getItem("selectedVoice") ||
            "Microsoft Brian Online (Natural) - English (United States)";

        let isSpeaking = false;
        let selectVoice: SpeechSynthesisVoice | null = null;
        let currentRate = parseFloat(localStorage.getItem("speechRate") || "1");

        /* ---------- Paste ---------- */
        const onPaste = (e: ClipboardEvent) => {
            const html =
                e.clipboardData?.getData("text/html") ||
                e.clipboardData?.getData("text/plain");

            if (!html || !contentRef.current) return;

            contentRef.current.innerHTML = html.replaceAll("**", "").trim();
            initializeQuestions();
            Prism.highlightAll();
            window.scrollTo({ top: 0, behavior: "smooth" });
        };

        document.addEventListener("paste", onPaste);

        /* ---------- Voices ---------- */
        const select = document.getElementById(
            "voice-select"
        ) as HTMLSelectElement;

        const populateVoices = () => {
            const voices = speechSynthesis.getVoices();
            select.innerHTML = "";

            voices.forEach((v) => {
                const opt = document.createElement("option");
                opt.value = v.name;
                opt.textContent = v.name;
                select.appendChild(opt);
                if (v.name === defaultVoiceName) selectVoice = v;
            });

            if (selectVoice) select.value = selectVoice.name;
        };

        speechSynthesis.onvoiceschanged = populateVoices;

        select?.addEventListener("change", () => {
            localStorage.setItem("selectedVoice", select.value);
            selectVoice =
                speechSynthesis.getVoices().find(v => v.name === select.value) || null;
        });

        /* ---------- Rate ---------- */
        const slider = document.getElementById("rate-slider") as HTMLInputElement;
        const rateValue = document.getElementById("rate-value");

        if (slider && rateValue) {
            slider.value = String(currentRate);
            rateValue.textContent = currentRate.toFixed(1);

            slider.oninput = () => {
                currentRate = parseFloat(slider.value);
                rateValue.textContent = currentRate.toFixed(1);
                localStorage.setItem("speechRate", String(currentRate));
            };
        }

        /* ---------- Keyboard ---------- */
        const onKeydown = (e: KeyboardEvent) => {
            if (e.key === " ") {
                e.preventDefault();
                speechSynthesis.cancel();
                isSpeaking = false;
            } else if (e.key === "d") {
                e.preventDefault();
                isSpeaking ? speechSynthesis.pause() : speechSynthesis.resume();
                isSpeaking = !isSpeaking;
            }
        };

        document.addEventListener("keydown", onKeydown);

        /* ---------- Speak ---------- */
        function speak(text: string) {
            speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(text);
            u.rate = currentRate;
            if (selectVoice) u.voice = selectVoice;
            u.onstart = () => (isSpeaking = true);
            u.onend = () => (isSpeaking = false);
            speechSynthesis.speak(u);
        }

        /* ---------- Core Logic（原样迁移） ---------- */
        function initializeQuestions() {
            document.querySelectorAll('.options').forEach((cn, qIndex) => {
                const container = cn as HTMLDivElement
                if (container.dataset.processed === 'true') return;
                container.dataset.processed = 'true';

                container.style.marginTop = "30px"

                const originalAnswer = Number(container.dataset.answer);
                if (isNaN(originalAnswer) || originalAnswer < 1) return;

                const children = Array.from(container.children);
                if (children.length < 2) return;

                const question = children[0] as HTMLDivElement;

                const explainDiv = container.querySelector(".explain") as HTMLDivElement
                if(explainDiv){
                    explainDiv.style.display = "none"
                }

                const optionElements = children.filter(child => !child.classList.contains('explain')).slice(1);
                optionElements.forEach((opt, i) => {
                    const option = opt as HTMLDivElement;
                    option.dataset.origIndex = String(i);
                    option.textContent = opt.textContent.replace(/^\d+\.\s*/, '').trim();
                });

                const shouldShuffle = container.dataset.shuffle !== 'false';
                if (shouldShuffle) {
                    for (let i = optionElements.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [optionElements[i], optionElements[j]] = [optionElements[j], optionElements[i]];
                    }
                    optionElements.forEach(opt => container.appendChild(opt));
                }

                if (explainDiv) {
                    // explainDiv.style.fontStyle = "italic"
                    explainDiv.style.fontFamily = "Corbel"
                    container.appendChild(explainDiv);
                }

                const displayOptions = Array.from(container.children).slice(1);

                const correctOrigIndex = originalAnswer - 1;
                const newAnswerIndex = displayOptions.findIndex(opt =>
                    Number((opt as HTMLDivElement).dataset.origIndex) === correctOrigIndex
                ) + 1;
                container.dataset.answer = String(newAnswerIndex);

                displayOptions.forEach((opt, i) => {
                    const cleanText = opt.textContent.trim();
                    opt.textContent = opt.className === 'explain' ? cleanText : `${i + 1}. ${cleanText}`;
                });

                question.style.fontWeight = 'bold';
                question.style.margin = '5px 0px 15px 0';
                question.style.color = '#bbdefb';
                question.style.fontSize = '25px';
                question.style.cursor = 'pointer';
                question.style.display = 'flex'
                question.style.alignItems = 'center';

                question.addEventListener("click", (event) => {
                    event.stopPropagation();
                    speak(textToCopy)
                })

                // 创建一个button
                const copyButton = document.createElement('button');
                copyButton.textContent = 'Copy';
                const questionText = question.textContent.trim();
                const optionsText = displayOptions.map((opt, displayIdx) => {
                    const cleanText = opt.textContent.trim();
                    return opt.className === "explain" ? "" : `${cleanText}`;// ${displayIdx + 1}.
                }).join('\n');
                const textToCopy = `${questionText}\n${optionsText}`;

                question.textContent = `${qIndex+1}. ${questionText}`;

                copyButton.addEventListener("click", (event) => {
                    event.stopPropagation();
                    // 复制问题和选项
                    navigator.clipboard.writeText(textToCopy).then(() => {
                    }).catch(err => {
                        alert("Failed to copy: " + err)
                    });
                })
                question.appendChild(copyButton);

                const exportButton = document.createElement('button');
                exportButton.textContent = 'Export';
                exportButton.addEventListener("click", (event) => {
                    event.stopPropagation();
                    let result = `${questionText}</div>|${container.dataset.answer}|`
                    displayOptions.forEach((opt, displayIdx) => {
                        if(opt.className !== "explain"){
                            result += `<div class="option">${opt.textContent.trim()}</div>`
                        }
                    })
                    result += `|${explainDiv.textContent.trim()}`
                    navigator.clipboard.writeText(result).then(() => {
                    }).catch(err => {
                        alert("Failed to copy: " + err)
                    });
                })
                question.appendChild(exportButton);

                displayOptions.forEach((o, displayIdx) => {
                    const opt = o as HTMLDivElement;
                    opt.style.padding = '8px 12px';
                    opt.style.margin = opt.className === "explain"? "15px 4px 0 0"  : '4px 0';
                    opt.style.border = '1px solid #333';
                    opt.style.borderRadius = '6px';
                    opt.style.cursor = 'pointer';
                    opt.style.transition = 'all 0.3s';
                    opt.style.userSelect = 'none';
                    opt.style.backgroundColor = '#1e1e1e';
                    opt.style.color = '#e0e0e0';
                    opt.dataset.selected = "false";

                    // Hover 效果：仅在未被选中时生效
                    opt.addEventListener('mouseenter', () => {
                        if (opt.dataset.selected === "false") {
                            opt.style.backgroundColor = '#2c2c2c';
                        }
                    });
                    opt.addEventListener('mouseleave', () => {
                        if (opt.dataset.selected === "false") {
                            opt.style.backgroundColor = '#1e1e1e';
                        }
                    });

                    // 点击选项
                    opt.addEventListener('click', () => {
                        if(opt.className === "explain"){
                            speak(opt.textContent)
                            return
                        }

                        window.speechSynthesis.cancel();

                        displayOptions.forEach(o => {
                            const opt = o as HTMLDivElement;
                            opt.style.backgroundColor = '#1e1e1e';
                            opt.style.color = '#e0e0e0';
                            opt.dataset.selected = "false";
                        });

                        const currentAnswer = Number(container.dataset.answer);
                        const isCorrect = (displayIdx + 1) === currentAnswer;

                        if (isCorrect) {
                            opt.style.backgroundColor = '#1b5e20';
                            opt.style.color = '#a5d6a7';
                            // 判断text是否只由字母, 数字，逗号,句号, -, 空格组成
                            const lastContent = displayOptions[displayOptions.length-1].textContent
                            if (/^[a-zA-Z0-9,.()’+@"':/;`→—\[\]\-\s]+$/.test(lastContent)) {
                                speak(lastContent)
                            }
                        } else {
                            opt.style.backgroundColor = '#b71c1c';
                            opt.style.color = '#ffcccb';
                            const correctOpt = displayOptions[currentAnswer - 1] as HTMLDivElement;
                            if (correctOpt) {
                                correctOpt.style.backgroundColor = '#1b5e20';
                                correctOpt.style.color = '#a5d6a7';
                                correctOpt.dataset.selected = "true";
                            }
                            if(/^[a-zA-Z0-9,.()‘+@"':/;`→—\[\]\-\s]+$/.test(correctOpt.textContent)){
                                const lastContent = displayOptions[displayOptions.length-1].textContent
                                if (/^[a-zA-Z0-9,.()’+@"':/;`→—\[\]\-\s]+$/.test(lastContent)) {
                                    speak("The correct answer is "+ correctOpt.textContent.slice(2)+". "+lastContent)
                                } else {
                                    speak("The correct answer is "+ correctOpt.textContent.slice(2))
                                }
                            }
                        }

                        opt.dataset.selected = "true"; // 标记被选中
                        explainDiv.style.display = 'block';
                    });
                });

            });
            document.querySelectorAll('code').forEach(code => {
                // Ensure the parent 'pre' element has position: relative for absolute positioning of the button
                const pre = code.parentElement;
                if (pre && pre.tagName.toLowerCase() === 'pre') {
                    pre.style.position = 'relative';

                    // Create the copy button
                    const copyButton = document.createElement('button');
                    copyButton.textContent = 'Copy';
                    copyButton.className = 'copy-button'; // Optional: for easier CSS targeting

                    // Add click event to copy code content
                    copyButton.addEventListener('click', () => {
                        const textToCopy = code.textContent;
                        navigator.clipboard.writeText(textToCopy).then(() => {
                            // Optional: Provide feedback (e.g., change button text temporarily)
                            const originalText = copyButton.textContent;
                            copyButton.textContent = 'Copied';
                            setTimeout(() => { copyButton.textContent = originalText; }, 1000);
                        }).catch(err => {
                            console.error('Failed to copy code: ', err);
                            alert('Failed to copy code.');
                        });
                    });

                    // Append the button to the 'pre' element
                    pre.appendChild(copyButton);
                }
            });

        }

        return () => {
            document.removeEventListener("paste", onPaste);
            document.removeEventListener("keydown", onKeydown);
        };
    }, []);

    return (
        <>
            <h2
                className="text-center text-sky-300 text-4xl cursor-pointer my-6"
                onClick={() => location.reload()}
            >
                🌙 Options
            </h2>

            <div className="flex items-center h-8 mb-4">
                <select
                    id="voice-select"
                    className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1"
                />

                <div className="ml-5 flex items-center">
                    <label className="mr-2">Speed:</label>
                    <input
                        id="rate-slider"
                        type="range"
                        min="0.5"
                        max="2"
                        step="0.1"
                        className="mx-2"
                    />
                    <span id="rate-value" className="text-sky-300" />
                </div>
            </div>

            <div id="content" ref={contentRef} />
        </>
    );
}

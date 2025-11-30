document.addEventListener('DOMContentLoaded', () => {
    // --- Window Management ---
    const windows = document.querySelectorAll('.xp-window');
    const taskbarItems = document.getElementById('taskbar-items');
    let highestZ = 100;

    windows.forEach(win => {
        makeDraggable(win);
        makeResizable(win);
        setupWindowControls(win);
        createTaskbarItem(win);
        
        // Bring to front on mousedown
        win.addEventListener('mousedown', () => {
            highestZ++;
            win.style.zIndex = highestZ;
            updateTaskbarActive(win.id);
        });
    });

    function makeDraggable(elmnt) {
        let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
        const header = elmnt.querySelector('.title-bar');

        if (header) {
            header.onmousedown = dragMouseDown;
        }

        function dragMouseDown(e) {
            e = e || window.event;
            e.preventDefault();
            // get the mouse cursor position at startup:
            pos3 = e.clientX;
            pos4 = e.clientY;
            document.onmouseup = closeDragElement;
            // call a function whenever the cursor moves:
            document.onmousemove = elementDrag;
        }

        function elementDrag(e) {
            e = e || window.event;
            e.preventDefault();
            // calculate the new cursor position:
            pos1 = pos3 - e.clientX;
            pos2 = pos4 - e.clientY;
            pos3 = e.clientX;
            pos4 = e.clientY;
            // set the element's new position:
            elmnt.style.top = (elmnt.offsetTop - pos2) + "px";
            elmnt.style.left = (elmnt.offsetLeft - pos1) + "px";
        }

        function closeDragElement() {
            // stop moving when mouse button is released:
            document.onmouseup = null;
            document.onmousemove = null;
        }
    }

    function makeResizable(win) {
        const resizers = ['r', 'b', 'br'];
        resizers.forEach(type => {
            const resizer = document.createElement('div');
            resizer.className = `resizer resizer-${type}`;
            win.appendChild(resizer);
            
            resizer.addEventListener('mousedown', initResize);

            function initResize(e) {
                e.preventDefault();
                window.addEventListener('mousemove', resize);
                window.addEventListener('mouseup', stopResize);
            }

            function resize(e) {
                if (type === 'r' || type === 'br') {
                    win.style.width = (e.clientX - win.getBoundingClientRect().left) + 'px';
                }
                if (type === 'b' || type === 'br') {
                    win.style.height = (e.clientY - win.getBoundingClientRect().top) + 'px';
                }
            }

            function stopResize() {
                window.removeEventListener('mousemove', resize);
                window.removeEventListener('mouseup', stopResize);
            }
        });
    }

    function setupWindowControls(win) {
        const closeBtn = win.querySelector('.close');
        const minBtn = win.querySelector('button[aria-label="Minimize"]');
        const maxBtn = win.querySelector('button[aria-label="Maximize"]');

        if (closeBtn) {
            closeBtn.onclick = () => {
                win.style.display = 'none';
                const taskItem = document.getElementById(`task-${win.id}`);
                if (taskItem) taskItem.style.display = 'none';
            };
        }

        if (minBtn) {
            minBtn.onclick = () => {
                win.style.display = 'none';
                const taskItem = document.getElementById(`task-${win.id}`);
                if (taskItem) taskItem.classList.remove('active');
            };
        }
        
        // Maximize/Restore
        if (maxBtn) {
            maxBtn.onclick = () => {
                if (win.classList.contains('maximized')) {
                    win.classList.remove('maximized');
                    win.style.top = win.dataset.prevTop;
                    win.style.left = win.dataset.prevLeft;
                    win.style.width = win.dataset.prevWidth;
                    win.style.height = win.dataset.prevHeight;
                } else {
                    win.dataset.prevTop = win.style.top;
                    win.dataset.prevLeft = win.style.left;
                    win.dataset.prevWidth = win.style.width;
                    win.dataset.prevHeight = win.style.height;
                    
                    win.classList.add('maximized');
                    win.style.top = '0';
                    win.style.left = '0';
                    win.style.width = '100%';
                    win.style.height = 'calc(100% - 30px)'; // Minus taskbar
                }
            };
        }
    }

    function createTaskbarItem(win) {
        const title = win.querySelector('.title-bar-text').textContent;
        const btn = document.createElement('div');
        btn.className = 'taskbar-item';
        btn.id = `task-${win.id}`;
        btn.innerHTML = `<span class="icon"></span> ${title}`;
        
        btn.onclick = () => {
            if (win.style.display === 'none') {
                win.style.display = 'flex';
                highestZ++;
                win.style.zIndex = highestZ;
                btn.classList.add('active');
            } else {
                if (win.style.zIndex == highestZ) {
                    win.style.display = 'none';
                    btn.classList.remove('active');
                } else {
                    highestZ++;
                    win.style.zIndex = highestZ;
                    btn.classList.add('active');
                }
            }
        };

        taskbarItems.appendChild(btn);
    }

    function updateTaskbarActive(activeId) {
        document.querySelectorAll('.taskbar-item').forEach(item => {
            item.classList.remove('active');
        });
        const activeItem = document.getElementById(`task-${activeId}`);
        if (activeItem) activeItem.classList.add('active');
    }

    // --- Paint App Logic ---
    const canvas = document.getElementById('paint-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let painting = false;
        let color = '#000000';
        let tool = 'pencil'; // pencil, eraser

        // Resize canvas to fit container
        function resizeCanvas() {
            const container = canvas.parentElement;
            if (container.clientWidth === 0 || container.clientHeight === 0) return;

            // Save content if canvas has size
            let imgData = null;
            if (canvas.width > 0 && canvas.height > 0) {
                try {
                    imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                } catch (e) {
                    // Ignore if canvas not ready
                }
            }

            const oldWidth = canvas.width;
            const oldHeight = canvas.height;

            canvas.width = container.clientWidth;
            canvas.height = container.clientHeight;

            // Fill white background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Restore content
            if (imgData) {
                ctx.putImageData(imgData, 0, 0);
            }
        }
        
        // Use ResizeObserver to handle window open/maximize
        const resizeObserver = new ResizeObserver(() => resizeCanvas());
        resizeObserver.observe(canvas.parentElement);

        function startPosition(e) {
            painting = true;
            draw(e);
        }

        function finishedPosition() {
            painting = false;
            ctx.beginPath();
        }

        function draw(e) {
            if (!painting) return;
            
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            ctx.lineWidth = tool === 'eraser' ? 10 : 2;
            ctx.lineCap = 'round';
            ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;

            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, y);
        }

        canvas.addEventListener('mousedown', startPosition);
        canvas.addEventListener('mouseup', finishedPosition);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseleave', finishedPosition);

        // Tools
        document.querySelectorAll('.color-swatch').forEach(swatch => {
            swatch.addEventListener('click', (e) => {
                color = e.target.style.backgroundColor;
                tool = 'pencil';
            });
        });

        document.getElementById('tool-pencil').addEventListener('click', () => tool = 'pencil');
        document.getElementById('tool-eraser').addEventListener('click', () => tool = 'eraser');
        document.getElementById('tool-clear').addEventListener('click', () => {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        });
        
        // Save functionality
        const saveBtn = document.getElementById('tool-save');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => {
                const link = document.createElement('a');
                link.download = 'my-drawing.png';
                link.href = canvas.toDataURL();
                link.click();
            });
        }
    }
    
    // Start Menu (Visual only)
    const startBtn = document.querySelector('.start-button');
    startBtn.addEventListener('click', () => {
        startBtn.classList.toggle('active');
    });

    // --- Desktop Icons ---
    const icons = document.querySelectorAll('.desktop-icon');
    
    icons.forEach(icon => {
        // Single click to select
        icon.addEventListener('click', (e) => {
            e.stopPropagation();
            // Deselect all others
            icons.forEach(i => i.classList.remove('selected'));
            icon.classList.add('selected');
        });

        // Double click to open
        icon.addEventListener('dblclick', () => {
            const targetId = icon.dataset.target;
            
            // Special case for IE icon - now handled by window
            if (icon.id === 'icon-ie') {
                // Just let it open the window defined in data-target
            }

            if (targetId) {
                const win = document.getElementById(targetId);
                if (win) {
                    win.style.display = 'flex';
                    highestZ++;
                    win.style.zIndex = highestZ;
                    
                    // Ensure taskbar item is active/created
                    let taskItem = document.getElementById(`task-${targetId}`);
                    if (!taskItem) {
                        createTaskbarItem(win);
                        taskItem = document.getElementById(`task-${targetId}`);
                    }
                    if (taskItem) taskItem.classList.add('active');
                }
            }
        });
    });

    // Handle icons inside windows (like File Explorer)
    document.querySelectorAll('.window-body .desktop-icon').forEach(icon => {
        icon.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            const targetId = icon.dataset.target;
            if (targetId) {
                const win = document.getElementById(targetId);
                if (win) {
                    win.style.display = 'flex';
                    highestZ++;
                    win.style.zIndex = highestZ;
                    
                    let taskItem = document.getElementById(`task-${targetId}`);
                    if (!taskItem) {
                        createTaskbarItem(win);
                        taskItem = document.getElementById(`task-${targetId}`);
                    }
                    if (taskItem) taskItem.classList.add('active');
                }
            }
        });
        
        // Selection logic for window icons
        icon.addEventListener('click', (e) => {
            e.stopPropagation();
            // Deselect siblings
            const siblings = icon.parentElement.querySelectorAll('.desktop-icon');
            siblings.forEach(i => i.classList.remove('selected'));
            icon.classList.add('selected');
        });
    });

    // Deselect on desktop click
    document.querySelector('.desktop').addEventListener('click', () => {
        icons.forEach(i => i.classList.remove('selected'));
    });

    // --- Clock ---
    function updateClock() {
        const now = new Date();
        let hours = now.getHours();
        const minutes = now.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        
        hours = hours % 12;
        hours = hours ? hours : 12; // the hour '0' should be '12'
        const strMinutes = minutes < 10 ? '0' + minutes : minutes;
        
        const timeString = hours + ':' + strMinutes + ' ' + ampm;
        const tray = document.querySelector('.tray');
        if (tray) {
            tray.textContent = timeString;
        }
    }

    setInterval(updateClock, 1000);
    updateClock();
});

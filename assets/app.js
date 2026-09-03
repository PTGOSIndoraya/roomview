(function () {
    const cfg = window.APP_CONFIG;
    const [dayStartH, dayStartM] = cfg.dayStart.split(':').map(Number);
    const [dayEndH, dayEndM] = cfg.dayEnd.split(':').map(Number);
    const dayStartMin = dayStartH * 60 + dayStartM;
    const dayEndMin = dayEndH * 60 + dayEndM;
    const totalMin = dayEndMin - dayStartMin;
    const PX_PER_MIN = 1; // 60px per hour
    const totalHeight = totalMin * PX_PER_MIN;

    const ROOM_COLORS = ['#4285F4', '#0B8043', '#8E24AA', '#E37400', '#D50000', '#039BE5', '#616161'];
    const EVENT_COLORS = [
        { bg: '#E8F0FE', text: '#1967D2' },
        { bg: '#E6F4EA', text: '#188038' },
        { bg: '#F3E8FD', text: '#8430CE' },
        { bg: '#FEF7E0', text: '#B06000' },
        { bg: '#FCE8E6', text: '#C5221F' },
        { bg: '#E4F7FB', text: '#127489' },
        { bg: '#FDE7F3', text: '#C4268B' },
        { bg: '#EAEDF3', text: '#3C4257' },
    ];

    function colorForEvent(id) {
        let hash = 0;
        for (let i = 0; i < id.length; i++) {
            hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
        }
        return EVENT_COLORS[hash % EVENT_COLORS.length];
    }

    const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu'];
    const DAY_ABBR = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    // ---- DOM refs ----
    const datePicker = document.getElementById('datePicker');
    const dateTrigger = document.getElementById('dateTrigger');
    const dateWeekday = document.getElementById('dateWeekday');
    const dateFull = document.getElementById('dateFull');
    const dateRelative = document.getElementById('dateRelative');
    const errorBanner = document.getElementById('errorBanner');
    const roomLegend = document.getElementById('roomLegend');
    const lastUpdated = document.getElementById('lastUpdated');

    const panels = {
        day: document.getElementById('panel-day'),
        week: document.getElementById('panel-week'),
        month: document.getElementById('panel-month'),
    };
    const viewButtons = document.querySelectorAll('.view-switch button');

    const roomHeaders = document.getElementById('roomHeaders');
    const timeCol = document.getElementById('timeCol');
    const roomColumns = document.getElementById('roomColumns');

    const weekGrid = document.getElementById('weekGrid');
    const monthGrid = document.getElementById('monthGrid');

    const modalOverlay = document.getElementById('eventModalOverlay');
    const modalBody = document.getElementById('modalBody');
    const modalClose = document.getElementById('modalClose');

    const dayModalOverlay = document.getElementById('dayModalOverlay');
    const dayModalBody = document.getElementById('dayModalBody');
    const dayModalClose = document.getElementById('dayModalClose');

    const RESPONSE_LABEL = {
        organizer: 'Organizer',
        accepted: 'Diterima',
        tentativelyAccepted: 'Tentatif',
        declined: 'Ditolak',
        notResponded: 'Belum respon',
        none: 'Belum respon',
    };

    let currentView = 'day';
    let refreshTimer = null;

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function pad(n) { return n < 10 ? '0' + n : '' + n; }

    function fmtDate(dateObj) {
        return dateObj.getFullYear() + '-' + pad(dateObj.getMonth() + 1) + '-' + pad(dateObj.getDate());
    }

    function parseDateStr(str) {
        const [y, m, d] = str.split('-').map(Number);
        return new Date(y, m - 1, d);
    }

    function addDays(dateObj, n) {
        const d = new Date(dateObj);
        d.setDate(d.getDate() + n);
        return d;
    }

    function startOfWeek(dateObj) {
        const dow = dateObj.getDay(); // 0=Sun..6=Sat
        const diffToMonday = (dow + 6) % 7;
        return addDays(dateObj, -diffToMonday);
    }

    function todayStr() { return fmtDate(new Date()); }

    function isSameDate(a, b) {
        return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    }

    function minutesSinceMidnight(dateObj) {
        return dateObj.getHours() * 60 + dateObj.getMinutes() + dateObj.getSeconds() / 60;
    }

    function yFromMinutes(min) {
        const clamped = Math.max(dayStartMin, Math.min(dayEndMin, min));
        return (clamped - dayStartMin) * PX_PER_MIN;
    }

    function fmtTime(dateObj) {
        return pad(dateObj.getHours()) + ':' + pad(dateObj.getMinutes());
    }

    // ---- Event modal (day view, per-meeting detail) ----

    function openEventModal(ev, roomName, color) {
        const start = new Date(ev.start);
        const end = new Date(ev.end);

        const attendeesHtml = (ev.attendees && ev.attendees.length)
            ? '<ul class="attendee-list">' + ev.attendees.map(a =>
                `<li><span>${escapeHtml(a.name)}</span><span class="attendee-status status-${a.response}">${RESPONSE_LABEL[a.response] || a.response}</span></li>`
              ).join('') + '</ul>'
            : '<span class="modal-empty">Tidak ada data peserta</span>';

        modalBody.innerHTML = `
            <div class="modal-color-bar" style="background:${color.text}"></div>
            <div class="modal-title">${escapeHtml(ev.title)}</div>
            <div class="modal-row"><span class="modal-label">Ruangan</span><span>${escapeHtml(roomName)}</span></div>
            <div class="modal-row"><span class="modal-label">Waktu</span><span>${fmtTime(start)} - ${fmtTime(end)}</span></div>
            <div class="modal-row"><span class="modal-label">Organizer</span><span>${escapeHtml(ev.organizer || '-')}</span></div>
            ${ev.location ? `<div class="modal-row"><span class="modal-label">Lokasi</span><span>${escapeHtml(ev.location)}</span></div>` : ''}
            <div class="modal-row modal-row-top"><span class="modal-label">Peserta</span>${attendeesHtml}</div>
            ${ev.bodyPreview ? `<div class="modal-row modal-row-top"><span class="modal-label">Catatan</span><span class="modal-body-preview">${escapeHtml(ev.bodyPreview)}</span></div>` : ''}
        `;
        modalOverlay.hidden = false;
    }

    function closeEventModal() { modalOverlay.hidden = true; }

    modalClose.addEventListener('click', closeEventModal);
    modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeEventModal(); });

    // ---- Day-summary modal (month view, click a date) ----

    function openDayModal(dateObj, entries) {
        const listHtml = entries.length
            ? '<div class="modal-event-list">' + entries.map(e => `
                <div class="modal-event">
                    <span class="dot" style="background:${ROOM_COLORS[e.roomIdx % ROOM_COLORS.length]}"></span>
                    <div class="info">
                        <span class="ev-title">${escapeHtml(e.title)}</span>
                        <span class="ev-meta">${fmtTime(e.start)}-${fmtTime(e.end)} &middot; ${escapeHtml(e.roomName)}</span>
                    </div>
                </div>
              `).join('') + '</div>'
            : '<div class="modal-empty">Tidak ada meeting terjadwal di tanggal ini.</div>';

        dayModalBody.innerHTML = `
            <div class="modal-date">${DAY_NAMES[dateObj.getDay()]}</div>
            <div class="modal-title">${dateObj.getDate()} ${MONTH_NAMES[dateObj.getMonth()]} ${dateObj.getFullYear()}</div>
            ${listHtml}
        `;
        dayModalOverlay.hidden = false;
    }

    function closeDayModal() { dayModalOverlay.hidden = true; }

    dayModalClose.addEventListener('click', closeDayModal);
    dayModalOverlay.addEventListener('click', (e) => { if (e.target === dayModalOverlay) closeDayModal(); });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        closeEventModal();
        closeDayModal();
    });

    // ---- Header (date hero) ----

    function updateDateHero(anchorStr) {
        const anchor = parseDateStr(anchorStr);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        dateRelative.classList.remove('is-past', 'is-future');

        if (currentView === 'day') {
            const diffDays = Math.round((anchor - today) / 86400000);
            dateWeekday.textContent = DAY_NAMES[anchor.getDay()];
            dateFull.textContent = `${anchor.getDate()} ${MONTH_NAMES[anchor.getMonth()]} ${anchor.getFullYear()}`;
            if (diffDays === 0) {
                dateRelative.textContent = 'Hari ini'; dateRelative.hidden = false;
            } else if (diffDays === 1) {
                dateRelative.textContent = 'Besok'; dateRelative.classList.add('is-future'); dateRelative.hidden = false;
            } else if (diffDays === -1) {
                dateRelative.textContent = 'Kemarin'; dateRelative.classList.add('is-past'); dateRelative.hidden = false;
            } else {
                dateRelative.hidden = true;
            }
        } else if (currentView === 'week') {
            const ws = startOfWeek(anchor);
            const we = addDays(ws, 6);
            dateWeekday.textContent = 'Minggu';
            dateFull.textContent = ws.getMonth() === we.getMonth()
                ? `${ws.getDate()}-${we.getDate()} ${MONTH_ABBR[we.getMonth()]} ${we.getFullYear()}`
                : `${ws.getDate()} ${MONTH_ABBR[ws.getMonth()]} - ${we.getDate()} ${MONTH_ABBR[we.getMonth()]} ${we.getFullYear()}`;
            const isCurrentWeek = isSameDate(startOfWeek(today), ws);
            dateRelative.hidden = !isCurrentWeek;
            if (isCurrentWeek) dateRelative.textContent = 'Minggu ini';
        } else {
            dateWeekday.textContent = 'Bulan';
            dateFull.textContent = `${MONTH_NAMES[anchor.getMonth()]} ${anchor.getFullYear()}`;
            const isCurrentMonth = anchor.getMonth() === today.getMonth() && anchor.getFullYear() === today.getFullYear();
            dateRelative.hidden = !isCurrentMonth;
            if (isCurrentMonth) dateRelative.textContent = 'Bulan ini';
        }
    }

    function renderLegend(rooms) {
        roomLegend.innerHTML = '';
        rooms.forEach((room, idx) => {
            const span = document.createElement('span');
            span.innerHTML = `<span class="legend-dot" style="background:${ROOM_COLORS[idx % ROOM_COLORS.length]}"></span>${escapeHtml(room.name)}`;
            roomLegend.appendChild(span);
        });
        roomLegend.hidden = currentView === 'day';
    }

    // ---- Day view ----

    function buildTimeColAndGridlines(container) {
        container.innerHTML = '';
        container.style.height = totalHeight + 'px';
        for (let h = Math.ceil(dayStartMin / 60); h * 60 <= dayEndMin; h++) {
            const y = yFromMinutes(h * 60);
            const label = document.createElement('div');
            label.className = 'time-label';
            label.style.top = y + 'px';
            label.textContent = pad(h) + ':00';
            container.appendChild(label);
        }
    }

    function addGridlines(track) {
        for (let h = Math.ceil(dayStartMin / 60); h * 60 <= dayEndMin; h++) {
            const y = yFromMinutes(h * 60);
            const line = document.createElement('div');
            line.className = 'hour-gridline';
            line.style.top = y + 'px';
            track.appendChild(line);
        }
    }

    function renderDay(data) {
        roomHeaders.innerHTML = '';
        roomColumns.innerHTML = '';
        roomColumns.style.height = totalHeight + 'px';

        const isToday = data.date === todayStr();
        const now = new Date();
        const nowMin = minutesSinceMidnight(now);

        data.rooms.forEach((room, idx) => {
            const color = ROOM_COLORS[idx % ROOM_COLORS.length];

            const headerCell = document.createElement('div');
            headerCell.className = 'room-header-cell';
            headerCell.innerHTML = `<span class="dot" style="background:${color}"></span>${escapeHtml(room.name)}`;
            roomHeaders.appendChild(headerCell);

            const col = document.createElement('div');
            col.className = 'room-column';
            addGridlines(col);

            room.events.forEach(ev => {
                const start = new Date(ev.start);
                const end = new Date(ev.end);
                const startMin = minutesSinceMidnight(start);
                const endMin = minutesSinceMidnight(end);
                if (endMin < dayStartMin || startMin > dayEndMin) return;

                const top = yFromMinutes(startMin);
                const bottom = yFromMinutes(endMin);

                const eventColor = colorForEvent(ev.id);
                const block = document.createElement('div');
                block.className = 'event-block';
                block.style.top = top + 'px';
                block.style.height = Math.max(bottom - top, 18) + 'px';
                block.style.background = eventColor.bg;
                block.style.color = eventColor.text;
                block.style.borderColor = eventColor.text;
                block.title = ev.title + ' (' + fmtTime(start) + '-' + fmtTime(end) + ')'
                    + (ev.organizer ? ' by ' + ev.organizer : '');
                block.innerHTML = `<span class="event-time">${fmtTime(start)}-${fmtTime(end)}</span><span class="event-title">${escapeHtml(ev.title)}</span>`;
                block.addEventListener('click', () => openEventModal(ev, room.name, eventColor));
                col.appendChild(block);
            });

            if (isToday && nowMin >= dayStartMin && nowMin <= dayEndMin) {
                const nowLine = document.createElement('div');
                nowLine.className = 'now-line';
                nowLine.style.top = yFromMinutes(nowMin) + 'px';
                col.appendChild(nowLine);
            }

            roomColumns.appendChild(col);
        });
    }

    // ---- Shared: bucket events by date across rooms ----

    function bucketEventsByDate(rooms) {
        const map = {};
        rooms.forEach((room, roomIdx) => {
            room.events.forEach(ev => {
                const start = new Date(ev.start);
                const end = new Date(ev.end);
                const key = fmtDate(start);
                if (!map[key]) map[key] = [];
                map[key].push({
                    id: ev.id, title: ev.title, start, end,
                    roomIdx, roomName: room.name,
                });
            });
        });
        Object.values(map).forEach(list => list.sort((a, b) => a.start - b.start));
        return map;
    }

    // ---- Week view ----

    function renderWeek(data, anchorStr) {
        weekGrid.innerHTML = '';
        const ws = startOfWeek(parseDateStr(anchorStr));
        const days = [0, 1, 2, 3, 4, 5, 6].map(n => addDays(ws, n));
        const byDate = bucketEventsByDate(data.rooms);
        const today = new Date();

        weekGrid.appendChild(el('div', 'week-corner', 'Ruangan'));
        days.forEach(d => {
            const isToday = isSameDate(d, today);
            weekGrid.appendChild(el('div', 'week-day-head' + (isToday ? ' is-today' : ''),
                `<span class="wd">${DAY_ABBR[d.getDay()]}</span><span class="dn">${d.getDate()}</span>`));
        });

        data.rooms.forEach((room, roomIdx) => {
            const color = ROOM_COLORS[roomIdx % ROOM_COLORS.length];
            weekGrid.appendChild(el('div', 'week-room-label', `<span class="legend-dot" style="background:${color}"></span>${escapeHtml(room.name)}`));

            days.forEach(d => {
                const key = fmtDate(d);
                const entries = (byDate[key] || []).filter(e => e.roomIdx === roomIdx);
                const cell = el('div', 'week-cell');
                entries.slice(0, 2).forEach(entry => {
                    const pill = el('div', 'week-pill', escapeHtml(entry.title));
                    pill.style.background = color + '1a';
                    pill.style.color = color;
                    pill.style.borderColor = color + '40';
                    pill.title = `${fmtTime(entry.start)}-${fmtTime(entry.end)} ${entry.title}`;
                    cell.appendChild(pill);
                });
                if (entries.length > 2) {
                    cell.appendChild(el('div', 'week-more', `+${entries.length - 2} lainnya`));
                }
                weekGrid.appendChild(cell);
            });
        });
    }

    // ---- Month view ----

    function renderMonth(data, anchorStr) {
        monthGrid.innerHTML = '';
        const anchor = parseDateStr(anchorStr);
        const year = anchor.getFullYear();
        const month = anchor.getMonth();
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month + 1, 0);
        const gridStart = addDays(monthStart, -((monthStart.getDay() + 6) % 7));
        const byDate = bucketEventsByDate(data.rooms);
        const today = new Date();

        const cells = [];
        let cur = gridStart;
        do {
            cells.push(new Date(cur));
            cur = addDays(cur, 1);
        } while (cur <= monthEnd || cells.length % 7 !== 0);

        cells.forEach(d => {
            const outside = d.getMonth() !== month;
            const cell = el('div', 'month-cell' + (outside ? ' is-outside' : ''));
            const isToday = isSameDate(d, today);
            cell.appendChild(el('span', 'month-daynum' + (isToday ? ' is-today' : ''), String(d.getDate())));

            const entries = outside ? [] : (byDate[fmtDate(d)] || []);
            if (entries.length) {
                const roomIdxs = [...new Set(entries.map(e => e.roomIdx))];
                const dots = el('div', 'month-dots');
                roomIdxs.forEach(ri => {
                    const dot = el('span', 'month-dot');
                    dot.style.background = ROOM_COLORS[ri % ROOM_COLORS.length];
                    dots.appendChild(dot);
                });
                cell.appendChild(dots);
                cell.appendChild(el('span', 'month-count', `${entries.length} meeting`));
            }

            if (!outside) {
                cell.classList.add('is-clickable');
                cell.setAttribute('tabindex', '0');
                cell.setAttribute('role', 'button');
                cell.setAttribute('aria-label', `Lihat detail ${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`);
                const handler = () => openDayModal(d, entries);
                cell.addEventListener('click', handler);
                cell.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handler(); }
                });
            }

            monthGrid.appendChild(cell);
        });
    }

    function el(tag, cls, html) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html !== undefined) e.innerHTML = html;
        return e;
    }

    // ---- Data loading ----

    function showError(message) {
        errorBanner.innerHTML = `<div class="error-banner">Gagal memuat data: ${message}</div>`;
    }

    function buildUrl(anchorStr) {
        if (currentView === 'day') {
            return `api/rooms-events.php?start=${anchorStr}&end=${anchorStr}`;
        }
        if (currentView === 'week') {
            const ws = startOfWeek(parseDateStr(anchorStr));
            const we = addDays(ws, 6);
            return `api/rooms-events.php?start=${fmtDate(ws)}&end=${fmtDate(we)}`;
        }
        const anchor = parseDateStr(anchorStr);
        const monthStart = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
        const monthEnd = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
        return `api/rooms-events.php?start=${fmtDate(monthStart)}&end=${fmtDate(monthEnd)}`;
    }

    function load() {
        const anchor = datePicker.value || todayStr();
        updateDateHero(anchor);
        errorBanner.innerHTML = '';

        fetch(buildUrl(anchor))
            .then(res => res.json())
            .then(data => {
                if (data.error) { showError(data.error); return; }
                renderLegend(data.rooms);
                if (currentView === 'day') renderDay(data);
                else if (currentView === 'week') renderWeek(data, anchor);
                else renderMonth(data, anchor);
                lastUpdated.textContent = 'Update terakhir: ' + fmtTime(new Date());
            })
            .catch(err => showError(err.message));
    }

    function setView(view) {
        if (view === currentView) return;
        currentView = view;
        viewButtons.forEach(b => b.classList.toggle('active', b.dataset.view === view));
        Object.entries(panels).forEach(([key, panel]) => panel.classList.toggle('active', key === view));
        load();
    }

    function shiftDate(delta) {
        const current = parseDateStr(datePicker.value || todayStr());
        if (currentView === 'day') current.setDate(current.getDate() + delta);
        else if (currentView === 'week') current.setDate(current.getDate() + delta * 7);
        else current.setMonth(current.getMonth() + delta, 1);
        datePicker.value = fmtDate(current);
        load();
    }

    function startAutoRefresh() {
        if (refreshTimer) clearInterval(refreshTimer);
        refreshTimer = setInterval(load, cfg.refreshIntervalMs);
    }

    viewButtons.forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));

    document.getElementById('prevDay').addEventListener('click', () => shiftDate(-1));
    document.getElementById('nextDay').addEventListener('click', () => shiftDate(1));
    document.getElementById('todayBtn').addEventListener('click', () => {
        datePicker.value = todayStr();
        load();
    });
    dateTrigger.addEventListener('click', () => {
        if (typeof datePicker.showPicker === 'function') datePicker.showPicker();
        else datePicker.click();
    });
    datePicker.addEventListener('change', load);

    datePicker.value = todayStr();
    buildTimeColAndGridlines(timeCol);
    load();
    startAutoRefresh();
})();

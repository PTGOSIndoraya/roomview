(function () {
    const cfg = window.APP_CONFIG;
    const [dayStartH, dayStartM] = cfg.dayStart.split(':').map(Number);
    const [dayEndH, dayEndM] = cfg.dayEnd.split(':').map(Number);
    const dayStartMin = dayStartH * 60 + dayStartM;
    const dayEndMin = dayEndH * 60 + dayEndM;
    const totalMin = dayEndMin - dayStartMin;
    const PX_PER_MIN = 1; // 60px per hour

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
    const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    const datePicker = document.getElementById('datePicker');
    const dateTrigger = document.getElementById('dateTrigger');
    const dateWeekday = document.getElementById('dateWeekday');
    const dateFull = document.getElementById('dateFull');
    const dateRelative = document.getElementById('dateRelative');
    const errorBanner = document.getElementById('errorBanner');
    const roomHeaders = document.getElementById('roomHeaders');
    const timeCol = document.getElementById('timeCol');
    const roomColumns = document.getElementById('roomColumns');
    const lastUpdated = document.getElementById('lastUpdated');
    const modalOverlay = document.getElementById('eventModalOverlay');
    const modalBody = document.getElementById('modalBody');
    const modalClose = document.getElementById('modalClose');

    const RESPONSE_LABEL = {
        organizer: 'Organizer',
        accepted: 'Diterima',
        tentativelyAccepted: 'Tentatif',
        declined: 'Ditolak',
        notResponded: 'Belum respon',
        none: 'Belum respon',
    };

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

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

    function closeEventModal() {
        modalOverlay.hidden = true;
    }

    modalClose.addEventListener('click', closeEventModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeEventModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeEventModal();
    });

    let refreshTimer = null;
    const totalHeight = totalMin * PX_PER_MIN;

    function todayStr() {
        const d = new Date();
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }

    function pad(n) { return n < 10 ? '0' + n : '' + n; }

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

    function updateDateHero(dateStr) {
        const [y, m, d] = dateStr.split('-').map(Number);
        const selected = new Date(y, m - 1, d);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const diffDays = Math.round((selected - today) / 86400000);

        dateWeekday.textContent = DAY_NAMES[selected.getDay()];
        dateFull.textContent = `${d} ${MONTH_NAMES[m - 1]} ${y}`;

        dateRelative.classList.remove('is-past', 'is-future');
        if (diffDays === 0) {
            dateRelative.textContent = 'Hari ini';
            dateRelative.hidden = false;
        } else if (diffDays === 1) {
            dateRelative.textContent = 'Besok';
            dateRelative.classList.add('is-future');
            dateRelative.hidden = false;
        } else if (diffDays === -1) {
            dateRelative.textContent = 'Kemarin';
            dateRelative.classList.add('is-past');
            dateRelative.hidden = false;
        } else {
            dateRelative.hidden = true;
        }
    }

    function render(data) {
        errorBanner.innerHTML = '';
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

        lastUpdated.textContent = 'Update terakhir: ' + fmtTime(new Date());
    }

    function showError(message) {
        errorBanner.innerHTML = `<div class="error-banner">Gagal memuat data: ${message}</div>`;
    }

    function load() {
        const date = datePicker.value || todayStr();
        updateDateHero(date);
        fetch('api/rooms-events.php?date=' + encodeURIComponent(date))
            .then(res => res.json())
            .then(data => {
                if (data.error) {
                    showError(data.error);
                    return;
                }
                render(data);
            })
            .catch(err => showError(err.message));
    }

    function shiftDate(days) {
        const current = new Date(datePicker.value || todayStr());
        current.setDate(current.getDate() + days);
        datePicker.value = current.getFullYear() + '-' + pad(current.getMonth() + 1) + '-' + pad(current.getDate());
        load();
    }

    function startAutoRefresh() {
        if (refreshTimer) clearInterval(refreshTimer);
        refreshTimer = setInterval(load, cfg.refreshIntervalMs);
    }

    document.getElementById('prevDay').addEventListener('click', () => shiftDate(-1));
    document.getElementById('nextDay').addEventListener('click', () => shiftDate(1));
    document.getElementById('todayBtn').addEventListener('click', () => {
        datePicker.value = todayStr();
        load();
    });
    dateTrigger.addEventListener('click', () => {
        if (typeof datePicker.showPicker === 'function') {
            datePicker.showPicker();
        } else {
            datePicker.click();
        }
    });
    datePicker.addEventListener('change', load);

    datePicker.value = todayStr();
    buildTimeColAndGridlines(timeCol);
    load();
    startAutoRefresh();
})();

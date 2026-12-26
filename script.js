const images1 = document.querySelectorAll('.slider-container-1 .slider-image');
      let index1 = 0;

      function changeImage1() {
        images1.forEach(image => image.style.display = 'none');
        index1 = (index1 + 1) % images1.length;
        images1[index1].style.display = 'block';
      }

      changeImage1(); 
      setInterval(changeImage1, 3000); 

      const images2 = document.querySelectorAll('.slider-container-2 .slider-image');
      let index2 = 0;

      function changeImage2() {
        images2.forEach(image => image.style.display = 'none');
        index2 = (index2 + 1) % images2.length;
        images2[index2].style.display = 'block';
      }

      changeImage2(); 
      setInterval(changeImage2, 3000);

// The visible Jamat column is the daily schedule. Its rows need not be sorted.
function readJamatSchedule() {
    const schedule = [];
    for (const row of document.getElementById('jamatSchedule').rows) {
        const name = row.cells[0]?.textContent.trim();
        const time = row.cells[2]?.textContent.trim() || '';
        const match = /^(0?[1-9]|1[0-2]):([0-5]\d)\s+(AM|PM)$/i.exec(time);
        if (!name || !match) continue;
        const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
        schedule.push({ name, hour, minute: Number(match[2]) });
    }
    return schedule;
}

const schedule = readJamatSchedule();
const twoDigits = value => String(value).padStart(2, '0');

function countdown(now) {
    let next;
    for (const { name, hour, minute } of schedule) {
        const time = new Date(now);
        time.setHours(hour, minute, 0, 0);
        if (time <= now) {
            time.setDate(time.getDate() + 1);
            time.setHours(hour, minute, 0, 0);
        }
        if (!next || time < next.time) next = { name, time };
    }
    if (!next) return '--:--:--';

    const seconds = Math.ceil((next.time - now) / 1000);
    const remaining = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
    return `${remaining.map(twoDigits).join(':')} until ${next.name} jamat`;
}

function civilCalendar() {
    try {
        const formatter = new Intl.DateTimeFormat('en-US', {
            calendar: 'islamic-civil', year: 'numeric', month: 'long', day: 'numeric',
        });
        // Older browsers may fall back to Gregorian dates without throwing.
        if (formatter.resolvedOptions().calendar === 'islamic-civil') return formatter;
    } catch {
        // A missing calendar must not prevent the clock from starting.
    }
    return null;
}

const hijri = civilCalendar();
function updateClock() {
    const now = new Date();
    const hour = now.getHours();
    const time = [hour % 12 || 12, now.getMinutes(), now.getSeconds()].map(twoDigits).join(':');
    document.getElementById('MyClockDisplay').textContent = time + (hour < 12 ? ' AM' : ' PM');
    document.getElementById('timeUntilNextJamat').textContent = countdown(now);
    document.getElementById('engDate').textContent = now.toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    document.getElementById('hijriDate').textContent = hijri ? hijri.format(now) : 'Unavailable';
}

updateClock();
setInterval(updateClock, 1000);

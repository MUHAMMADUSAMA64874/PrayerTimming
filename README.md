# Prayer timetable display

Open `index.html` in a browser. The clock follows the device's local time zone.
For the Karachi display, set the device to Asia/Karachi.

The bundled times are sample data. Verify all times with your local mosque before
using this board. The countdown reads the **JAMAT** column in `index.html` on
page load. Edit that column using 12-hour times such as `06:30 AM`, then reload.
It repeats the table daily and picks the next time chronologically, even if rows
are out of order. Invalid entries are skipped. With no usable entries it shows
`--:--:--`.

The Hijri date uses the browser's Islamic civil calendar and changes at local
midnight. It can differ from local moon sightings and sunset-based observance.
Browsers without this calendar show `Unavailable`.

Run `node --test` in this folder with Node.js 22 or newer and full ICU data.
The tests use the bundled table and a simulated local clock.

![Namaz Table](images/namaz%20table.png)

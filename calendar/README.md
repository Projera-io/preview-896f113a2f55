# Calendar module

The calendar is the housing calendar in the User app: properties and rigs down the side, nights across the top, and every stay as a bar from check-in to check-out. It covers section 3 of user-core.md: zoom levels, search and filters, the stay panel, adding employees by clicking or dragging over beds, moving and resizing stays, drafts with Done, assigning employees, capacity, Request housing, cleaning mode, cleaning routines, the Add employees and Add cleaning wizards, toasts with Undo, and the keyboard shortcuts.

## Why it is a separate module

The calendar was built and accepted as its own vanilla JavaScript app inside the prototype (user.html, shown in an iframe). Its behaviour is the reference: drag thresholds, snapping, draft handling, undo and every text were tuned there. Porting about 8600 lines to React in one step would change that behaviour in ways that are hard to see. So the module keeps the original code and only its look follows the app: Inter, the tokens from src/index.css, rounded-square buttons, shadcn-like popovers, panels, inputs and badges, Tabler icons, and portraits for people who have one.

The app shows it full-bleed under the app header with an iframe (src/user/calendar/CalendarFrame.tsx).

## Files

| File | What it holds |
| --- | --- |
| index.html | The markup the calendar draws into, and the script order: data.js, bridge.js, calendar.js |
| calendar.css | The calendar's styles. The "Projera look" section at the end maps it onto the app design |
| icons.css | Tabler icons as CSS masks, used as `<i class="i ic-NAME">` |
| data.js | The demo data: properties, rooms, employees, rotations, cleaning, suppliers and search records |
| bridge.js | The only code that talks to the app |
| calendar.js | The calendar itself, the original code reprinted to be readable |

## How it talks to the app

All messages go through `window.postMessage`. bridge.js documents each one.

- The app sends `{ source: "projera-app", type: "context", session, project, projects, portraits, people }` when the calendar says it is ready. The calendar uses the projects in its search, the portraits in its avatars, and shows exactly the people of the app's Employees with their stays (deleted or moved people leave, changed stays move).
- The calendar sends `{ source: "projera-calendar", type, ... }`:
  - `navigate` goes to an app path, for example Add property.
  - `open-employee` opens the employee in Employees.
  - `select-project` switches the open project.
  - `open-record` opens a car, supplier or request picked in the search.
  - `request-housing` creates a request in Requests from the Request housing panel.
  - `open-wizard` and `close-wizard` move between the calendar and the full-screen wizards.
  - `employees` and `stays` send people created here and stays placed, moved, resized or ended here to Employees, the Overview and the property pages.
- The app tells the calendar what to open first in the iframe hash: `#add-employees`, `#add-cleaning`, `#capacity` or `#stay=<id>`. App links use `/user/calendar?open=capacity`, `/user/calendar?stay=<id>`, `/user/calendar/add-employees` and `/user/calendar/add-cleaning`.
- Opened on its own, without the app, every message is skipped and the calendar shows its original toasts.

Which bed a person gets: the named people in data.js `employees` keep the bed in the third column, everyone else takes the first bed in order that is free for their nights. The app only stores the property and the dates, and its property pages place people the same way (`placeTonight` in src/user/properties/detail/build.ts), so the rooms on both sides match. Change both together.

The calendar keeps its own data in localStorage under `projera-calendar` and its view under `projera-calendar-view`. Clearing them brings back the demo data. Inside the app, the stored data only lives as long as the app's session: after a reload of the app the calendar starts again from the app's demo data.

## What a React port must keep

- Every behaviour above, with the same texts, the same order of steps and the same toasts, including Undo and Cmd or Ctrl Z.
- The keys: / search, 1 to 4 zoom, plus and minus, F full screen, Escape closes the top layer.
- Drag rules: a drag starts after a few pixels, stays snap to whole nights, a stay moved onto nights that are taken in that bed is marked as a clash while dragging, and drafts stay drafts until Done.
- Capacity counts bedrooms free each night, and the numbers in the header row must match the stays in the grid.
- The messages in bridge.js, so the app keeps working while the calendar is swapped.
- Speed with many rows: Pegasus camp alone has 150 rooms in three rigs.

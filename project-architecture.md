# LifeSync Project Structure

```text
LifeSync/
├── index.html
├── README.md
├── AGENTS.md
├── project-architecture.md
├── css/
│   ├── style.css
│   ├── components.css
│   └── responsive.css
└── js/
    ├── app.js
    ├── storage.js
    ├── date.js
    ├── theme.js
    ├── navigation.js
    ├── profile-data.js
    ├── profile-validation.js
    ├── profile-form.js
    ├── goals-data.js
    ├── goals-validation.js
    ├── goals-form.js
    ├── goal-units.js
    ├── dashboard-goals.js
    ├── activity-data.js
    ├── activity-validation.js
    ├── activity-form.js
    ├── activity-history.js
    ├── activity-progress.js
    └── activity-dashboard.js
```

## Activity & Walking Tracker

Milestone 03 supports manual activity entries for steps, walking distance, or both. Entries are saved in browser Local Storage under a date-based history. The Activity section supports editing, deleting, clearing history, and comparing a selected day's measurement with a matching walking goal. The dashboard summarizes the current local day.

Activity entries are user-entered. LifeSync does not read a device step counter or claim to track device-wide activity.

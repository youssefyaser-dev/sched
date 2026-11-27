# Sched

A cron expression parser, a plain-language describer and a small job scheduler. The preview page shows the next runs and which hours of the week a schedule touches.

![Weekday morning](docs/screenshots/weekday.png)

## What is inside
- `src/cron.js`: parses five-field expressions (`*`, lists, ranges, steps, month and weekday names, `@daily` style aliases) and finds the next run. Errors say which field is wrong. When both day of month and weekday are set, either one may match, like standard cron.
- `src/describe.js`: turns an expression into a sentence, for example `0 6 1 */3 *` becomes "At 06:00, on day 1 of the month, in January, April, July and October".
- `src/scheduler.js`: registers jobs, runs the ones that are due, records failures and supports pause. The clock is injected, so tests do not wait.

```js
import { nextRun, upcoming } from './src/cron.js';
nextRun('30 9 * * 1-5', new Date());          // next weekday 09:30
upcoming('*/15 * * * *', new Date(), 4);      // the next four runs
```

Times use the local time zone of the process. The tests pass in UTC, Africa/Cairo and America/New_York.

![Quarterly](docs/screenshots/quarterly-dark.png)

## Run and test
```
npm start      # http://localhost:8730
npm test
```
MIT licensed.

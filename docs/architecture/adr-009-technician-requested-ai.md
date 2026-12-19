# ADR-009: Technician-requested AI recommendations

## Decision

The project owner approved generating recommendations on demand from the
assigned technician's ticket screen. This extends D-035 and changes the
automatic trigger recorded in D-009 for this workflow.

Ticket creation records a `WAITING` analysis. The technician selects
**Generate recommendation** to queue processing. The existing worker calls
Gemini and stores validated output. The screen polls for completion and displays
the advisory result. A technician may request a new analysis after completion
or failure. Requests while processing share the existing job.

Only the assigned, active technician may request an analysis. Oracle locks and
revalidates the assignment before queuing it. Recommendations cannot modify
the official category, priority, assignment or ticket status.

Flyway V7 moves previously queued or processing automatic analyses to
`WAITING`. Completed results remain available. Deploy with the old API stopped
so an older worker cannot start additional provider calls during migration.

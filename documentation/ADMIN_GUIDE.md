# Administrator Guide — CYF AVMCC

## Claiming Initial Administrator Access
1. On a fresh database, navigate to `/login` and open **First-Run Admin Setup**.
2. Enter your administrator details (and `ADMIN_PASSCODE` if configured in server environment variables).
3. Once claimed, navigate to `/admin` (or click **Admin Console** in the Member Portal sidebar).

## Key Administrative Modules (`/admin`)
- **Overview & Audit**: View live database KPIs, family membership distribution, service attendance trend charts, and the chronological administrative audit trail.
- **Members & Roles**: Search members, assign RBAC roles (`member`, `family_leader`, `pastoral_leader`, `admin`, `super_admin`), approve or suspend accounts, and transfer members between families.
- **Attendance & QR Codes**: Create service sessions with custom expiration timers, display/regenerate live QR codes, manually mark attendance, and export attendance rosters as CSV.
- **Chaplain & Leadership Archive**: Update the **Current Chaplain** independently—previous chaplains and executives in the **Historical Leadership Archive** are never overwritten or deleted.
- **Events, Announcements & Content**: Publish events, target announcements to all members or a specific family, upload gallery memories, add study resources/bulletins, publish sermons, and post Daily Manna devotionals.
- **Prayers & Testimonies Moderation**: Review submitted testimonies (`pending` by default) to approve or reject publication, and update prayer follow-up statuses.
- **Games Management**: Create new Scripture Puzzle questions and Word Search grids, and review server-verified game submissions.
- **Pastoral Follow-Up (`/dashboard/pastoral`)**: Accessible exclusively to `pastoral_leader`, `admin`, and `super_admin` roles to manage private pastoral care notes and follow-up logs.

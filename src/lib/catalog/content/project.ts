import type { ChartContent } from "@/lib/catalog/types";

export const projectContent: Record<string, ChartContent> = {
  "gantt": {
    description:
      "A Gantt chart shows the schedule of a project on a calendar. Each row represents a task, and its bar extends from the first day to the last. Bars that overlap in time represent work in parallel.\n\nThis example shows the construction of the Eiffel Tower. The foundations took five months and the tower itself 21 months. The longest phase was the first platform, for which the builders raised the four legs.\n\nA basic Gantt chart shows dates, but not who performs the work. A task board is a better choice for daily assignments.",
    components: [
      "Task bars: the period of each phase",
      "Task list: the names of the phases on the left",
      "Calendar: years and quarters along the top",
      "Milestone: a star on the day when the structure reached its full height",
      "Date line: the opening of the tower to the public",
    ],
    bestFor: [
      "Construction: phases of a building from foundations to handover",
      "Software: release plan for one quarter",
      "Event management: preparations in the weeks before a conference",
      "Marketing: campaigns across the year",
      "Research: stages of a multi-year study",
    ],
  },
  "gantt-with-dependencies": {
    description:
      "A Gantt chart with dependencies connects tasks with arrows that show the order of work. An arrow leads from a task to the one that cannot start before the first is complete. Readers can follow the arrows to find the tasks that a delay affects.\n\nThis example shows the flight of Apollo 11. Each phase starts when the previous one ends, so the whole mission forms a single chain of eight days.\n\nToo many arrows make a schedule difficult to read, so only the important links should appear. A basic Gantt chart is a better choice for tasks that are independent of each other.",
    components: [
      "Phase bars: the days that each part of the mission takes",
      "Connectors: arrows from a phase to the one that waits for it",
      "Milestone: a star that marks the end of the mission",
      "Phase list: the names of the phases, in order",
      "Calendar: months and days along the top",
    ],
    bestFor: [
      "Building trades: walls that must be complete before the roof",
      "Product development: tests that wait for a finished prototype",
      "Manufacturing: assembly that waits for delivered parts",
      "Event licensing: permits that precede the sale of tickets",
      "Office relocation: painting before the delivery of furniture",
    ],
  },
  "draggable-gantt": {
    description:
      "A draggable Gantt chart allows users to reschedule tasks directly on the calendar. A bar moves to new dates when a user drags it, and a label shows the dates during the movement. The application receives the change and can save it.\n\nThis example shows the plan for the first helicopter flight on Mars in April 2021. The flight was scheduled for 11 April. A test ended early, so the helicopter Ingenuity flew on 19 April instead.\n\nManual scheduling is practical for a small number of tasks. Software that calculates the dates is a better choice for plans with hundreds of linked tasks.",
    components: [
      "Movable bars: the planned days of each step",
      "Step list: the names of the steps on the left",
      "Daily calendar: the dates to which a bar can move",
      "Date label: the new dates of a bar while it moves",
    ],
    bestFor: [
      "Project management: new dates for a task after a delay",
      "Workforce planning: shifts and leave of a team",
      "Vehicle rental: reservations by car and day",
      "Production planning: sequence of jobs on a machine",
      "Content marketing: publication dates in an editorial calendar",
    ],
  },
  "gantt-with-progress": {
    description:
      "A Gantt chart with progress fills each task bar according to the share of work that is complete. A vertical line marks the date of the report. A bar that is not filled up to the line indicates a delay.\n\nThis example shows the alignment of the mirrors of the Webb telescope on 24 March 2022. Five of the seven steps are complete and the sixth is at 57%. The last step has not started.\n\nPercentages of progress are often estimates. A checklist is a better choice when a task can only be complete or open.",
    components: [
      "Filled part of a bar: the completed share of the step",
      "Unfilled part of a bar: the remaining work, in gray",
      "Percentage labels: the progress of each step, above its bar",
      "Report line: the date to which the progress applies",
      "Weekly calendar: the first day of each week",
    ],
    bestFor: [
      "Consulting: status report for a client",
      "Building services: progress of each trade on a site",
      "Software development: completion of features before a release",
      "Online learning: completed chapters of a course",
      "Facility management: rooms already moved during an office relocation",
    ],
  },
  "gantt-with-non-working-days": {
    description:
      "A Gantt chart with non-working days shades the dates on which no work takes place. The shading explains why a task of five days can take a full week. A line marks the current day and separates past work from future work.\n\nThis example shows the Tour de France of 2025, with one row for each type of stage. The race has two rest days, and the line marks stage 12 on 17 July. The first mountain stage takes place only on the tenth day.\n\nIn a schedule of several months, weekends become too narrow to read. A Gantt chart without shading is a better choice for long tasks.",
    components: [
      "Stage bars: one day each, in the color of the stage type",
      "Rows: the types of stage",
      "Shaded columns: the two rest days",
      "Current day line: the position of the race on 17 July",
      "Calendar: every day of the race",
      "Legend: the colors of the stage types and the rest days",
    ],
    bestFor: [
      "Human resources: leave plan of a department with public holidays",
      "Civil engineering: site work around weekends",
      "Factory maintenance: planned stops of a production line",
      "Agile software teams: schedule of a sprint with its days off",
      "Sports: season calendar with rest periods",
    ],
  },
  "gantt-with-baseline": {
    description:
      "A Gantt chart with a baseline shows the planned and the actual dates of each task in the same row. The thin gray bar represents the plan, and the colored bar represents the actual work. A colored bar that ends further to the right indicates a delay.\n\nThis example follows the Webb telescope as it unfolded in space. The tensioning of the sunshield ended two days later than planned. The telescope reached its orbit one day after the planned date.\n\nThe format is suitable for a review after a project. A Gantt chart with progress is a better choice for work that is still under way.",
    components: [
      "Baseline bars: the dates of the plan before launch",
      "Actual bars: the dates on which each step took place",
      "Step list: the parts of the telescope that unfolded",
      "Launch line: the first day of the mission",
      "Legend: the meaning of the two types of bar",
    ],
    bestFor: [
      "Project management offices: review of a completed project",
      "Contract administration: contractual and actual completion dates",
      "Release planning: planned and actual dates of each version",
      "Procurement: promised and actual deliveries by supplier",
      "Public works: report on schedule delays for a city council",
    ],
  },
  "gantt-with-task-table": {
    description:
      "A Gantt chart with a task table places columns of details between the task names and the bars. Readers can find the owner of a task without a tooltip, which also makes the chart suitable for print.\n\nThis example shows the last servicing mission to the Hubble telescope in May 2009, with five spacewalks in five days. Two pairs of astronauts took turns. The fourth spacewalk was the longest, at 8 hours 2 minutes.\n\nEach column reduces the space for the calendar, so two or three columns are a practical limit. A data grid is a better choice for users who mostly sort and edit tasks.",
    components: [
      "Task column: the name of each activity",
      "Owner column: the astronauts who performed the activity",
      "Length column: the duration of each spacewalk",
      "Bars: the day of each activity",
      "Calendar: the days of the mission",
    ],
    bestFor: [
      "Project coordination: a plan with task owners for distribution by email",
      "Event production: running order with the responsible staff",
      "Construction management: tasks by subcontractor",
      "Hospitals: operating room schedule with surgical teams",
      "Creative agencies: jobs with the client and the account manager",
    ],
  },
  "gantt-with-critical-path": {
    description:
      "A Gantt chart with a critical path highlights the tasks that determine the end date of a project. A delay of one day in any of these tasks delays the whole project by a day. The other tasks have slack, which is the time that they can slip without this effect.\n\nThis example shows the Artemis II mission in 2026. A fuel leak and a helium fault affected tasks on the critical path, and the launch moved from February to April. The readiness review finished with a week of slack.\n\nThe critical path changes as work proceeds, so the chart requires regular updates. A Gantt chart with dependencies is sufficient when only the order of tasks matters.",
    components: [
      "Task bars: the steps of the mission, colored by kind of work",
      "Red connectors: the critical path through the schedule",
      "Slack bar: the time by which the readiness review could slip",
      "Milestone: a star on the day of splashdown",
      "Weekly calendar: January to April 2026",
      "Legend: the kinds of work, together with the path and the slack",
    ],
    bestFor: [
      "Heavy construction: tasks that hold up all later work",
      "Release management: open work that blocks a launch",
      "Process industry: plant shutdown with a fixed end date",
      "Exhibition planning: deliveries that are required before opening day",
      "Shipbuilding: order of work in a dry dock",
    ],
  },
  "gantt-with-work-breakdown": {
    description:
      "A Gantt chart with a work breakdown arranges a project as numbered phases and tasks. A number such as 2.3 identifies a task within its phase, and a table beside the calendar lists the details of each row.\n\nThis example shows Artemis I, the flight around the Moon in 2022, as of 28 November. The outbound trip is complete and the distant orbit is at 70%. The return has not started.\n\nThe table requires a wide screen. A chart of the four phases without their tasks is a better choice for a presentation slide.",
    components: [
      "Number column: the position of each row in the hierarchy",
      "Task table: the dates, progress and owner of each row",
      "Phase bars: the full period of each phase",
      "Task bars: the scheduled days, filled by progress",
      "Milestones: diamonds for single events, such as the launch",
      "Status line: the date to which the progress applies",
    ],
    bestFor: [
      "Building development: a project by stage and trade",
      "Mechanical engineering: a machine by assembly and component",
      "Enterprise software: a product by module and feature",
      "Government: a program by project and work package",
      "Festival organization: preparations by area of the site",
    ],
  },
  "gantt-with-summary-tasks": {
    description:
      "A Gantt chart with summary tasks groups the tasks of a project under phase bars. A summary bar extends from the first to the last day of its phase. The chart therefore supports a quick overview as well as a detailed reading.\n\nThis example shows Artemis I on 28 November 2022, the day on which the spacecraft was farthest from Earth. The spacecraft had passed the Moon a week earlier, and the return was still ahead.\n\nThe amount of detail requires careful reading. A basic Gantt chart is a better choice for a status update of a few minutes.",
    components: [
      "Summary bars: thin dark bars for whole phases",
      "Task bars: the work within a phase, with a paler part for work ahead",
      "Diamonds: milestones that take place on a single day",
      "Connectors: the order of tasks and milestones",
      "Status line: the day that separates past work from future work",
      "Legend: the color of each phase",
    ],
    bestFor: [
      "Steering committees: project overview with access to task detail",
      "Residential construction: floors and the work on each floor",
      "Agile development: epics with their backlog items",
      "Grant-funded research: work packages and their deliverables",
      "Consumer goods: product launch with the tasks of each team",
    ],
  },
  "scrollable-gantt": {
    description:
      "A scrollable Gantt chart displays one part of a long schedule and provides scroll bars for the rest. The text keeps its size, regardless of the number of days and rows.\n\nThis example holds 24 sports of the 2024 Olympic Games in Paris and displays 12 days at a time. Football and rugby start two days before the opening ceremony. Breaking takes only two days near the end of the Games.\n\nScrolling hides the overall picture. A chart with weeks on the axis is a better choice when the whole season must be visible at once.",
    components: [
      "Sport bars: the first to the last day of each competition",
      "Horizontal scroll bar: access to the other days",
      "Vertical scroll bar: access to the other rows",
      "Ceremony lines: the opening and the closing of the Games",
      "Legend: the color of each group of sports",
      "Movable bars: new dates for a competition when a user drags its bar",
    ],
    bestFor: [
      "Music festivals: program of several stages over many days",
      "Airport operations: shifts of a large ground crew",
      "Hotels: room reservations over a season",
      "Job shops: orders for every machine in the next quarter",
      "Transport: vehicles and their trips over a month",
    ],
  },
  "serpentine-timeline": {
    description:
      "A serpentine timeline places events along a path that changes direction at the end of each row. The folded path fits several decades into one view without scrolling.\n\nThis example shows first achievements on Mount Everest, from the ascent by Hillary and Tenzing in 1953 to 2001. The events cluster around 1980, when climbers began to look for more difficult ways to the summit.\n\nDistances along the path are proportional to time, so a gap represents years without an event. A straight timeline is a better choice for five or six events.",
    components: [
      "Path: the time scale, which runs to the right and then back to the left",
      "Markers: the events, positioned by date",
      "Marker colors: three kinds of achievement",
      "Year labels: the year of each event",
      "Legend: the kind of achievement behind each color",
      "Tooltip: the month of the event and a short description",
    ],
    bestFor: [
      "Corporate history: company milestones since the foundation",
      "Program management: deliveries over several years",
      "History teaching: main events of a century on one page",
      "Museums: the life of an artist on a wall panel",
      "Medicine: treatment history of one patient",
    ],
  },
  "network-waterfall": {
    description:
      "A network waterfall chart shows the files that a web page requests and the time that each request takes. A bar starts when the browser asks for the file, and its segments represent the phases of the request.\n\nThis example shows one recorded visit to the 1989 proposal for the World Wide Web. The page took 631 ms to load, and more than half of that time went into the connection. The four images load in parallel afterward.\n\nLong segments before the download indicate waiting time. One visit is not representative, so an assessment of a site requires the median of many measurements.",
    components: [
      "Request bars: one for each file, in order of the requests",
      "Connecting segments: the time to open a connection to the server",
      "Waiting segments: the time until the server responds",
      "Downloading segments: the time to transfer the file",
      "Time axis: milliseconds since the start of the page",
      "Legend: the phase behind each color",
    ],
    bestFor: [
      "Web development: files that delay the display of a page",
      "IT operations: phases of a slow request between services",
      "Logistics: stages of a delivery from order to arrival",
      "Hospital administration: waiting and treatment time of a visit",
      "Production control: idle and processing time of an order",
    ],
  },
};

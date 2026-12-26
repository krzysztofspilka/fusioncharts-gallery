import type { ChartContent } from "@/lib/catalog/types";

export const projectContent: Record<string, ChartContent> = {
  "gantt": {
    description:
      "A Gantt chart is a calendar for a project. Every row is a piece of work, and its bar runs from the first day to the last. Look down one date and you see everything going on that day. The example is the Eiffel Tower, taken from Gustave Eiffel's own reports. The foundations took five months and the tower itself twenty-one. Look at the first platform: raising the four legs was the longest part of all. The star marks the end of the climb, on 31 March 1889. A Gantt says when, and little else. For who does what today, a simple task board is more practical.",
    bestFor: {
      intro: "It answers what happens when, and what runs at the same time.",
      points: [
        "Construction: phases of a building",
        "Software: a release plan for the quarter",
        "Events: preparations in the weeks before",
        "Marketing: campaigns across the year",
        "Research: stages of a study",
      ],
    },
  },
  "gantt-with-dependencies": {
    description:
      "This Gantt chart adds arrows from each task to the one that waits for it. Now you see the order of the work and also the reason for it. Move one task in your mind and follow the arrows, and you know what else will move. The example is the flight of Apollo 11. Each phase starts when the one before is over, so the whole mission is a single chain of eight days. Nobody can land before reaching the orbit of the Moon. Draw only the links that matter. With an arrow for everything the chart becomes a plate of spaghetti, and a plain Gantt is better.",
    bestFor: {
      intro: "It shows which work is waiting for which.",
      points: [
        "Construction: walls before the roof",
        "Software: design before code, code before tests",
        "Manufacturing: parts before assembly",
        "Events: a permit before tickets go on sale",
        "Moving house: painting before furniture",
      ],
    },
  },
  "draggable-gantt": {
    description:
      "You reschedule here by hand: take a bar and pull it to other dates. A small label shows the new dates while you move it, and your app gets a message, so it can save the change. The example is the first helicopter flight on Mars, as planned in April 2021. The flight was set for 11 April. A test ended early, the team moved the date, and Ingenuity flew on the 19th. Pull the last two bars to where they really went. Dragging is fine for a few tasks. If the plan has hundreds with links between them, let your software work out the dates.",
    bestFor: {
      intro: "It lets you change the plan on the chart, without a form.",
      points: [
        "Projects: move a task after a delay",
        "HR: shifts and holidays of a team",
        "Rentals: bookings of cars or rooms",
        "Factories: jobs on a machine",
        "Marketing: posts in a content calendar",
      ],
    },
  },
  "gantt-with-progress": {
    description:
      "The bars of this Gantt fill up as the work gets done, and the percentage stands above them. Put today's line on it, and the chart answers the question every manager asks. A bar should be filled up to the line, and if it isn't, that task is late. The example shows the mirrors of the Webb telescope being aligned in 2022. On 24 March five of the seven steps are done, the sixth is at 57% and the last one hasn't begun. Careful with percentages, because people guess them. \"Done\" or \"not done\" is often more honest, and a checklist shows that better.",
    bestFor: {
      intro: "It compares how far each task has got with where it should be today.",
      points: [
        "Projects: a status report for the client",
        "Construction: progress of each trade",
        "Software: features of the next release",
        "Education: chapters of a course",
        "Moving offices: what is packed and what isn't",
      ],
    },
  },
  "gantt-with-non-working-days": {
    description:
      "Gray stripes mark the days when nobody works, and a line marks today. That settles two arguments at once: why a five-day task takes a week, and what should be finished by now. The example is the Tour de France of 2025, with its two rest days. Every row is a type of stage, so you can see how the race was built. The first mountain stage comes only on day ten, and the other five follow after the first rest day. The line stands on 17 July, stage 12. If your tasks last months, weekends turn into thin noise, so leave the stripes out.",
    bestFor: {
      intro: "It shows the days you really have, and where you are today.",
      points: [
        "HR: a holiday plan for the team",
        "Construction: work around weekends and public holidays",
        "Factories: planned stops of a line",
        "Software: a sprint with its days off",
        "Sport: a season with its breaks",
      ],
    },
  },
  "gantt-with-baseline": {
    description:
      "Every task has two bars here. The thin gray one is what you promised, and the colored one is what happened. When the colored bar sits to the right, you were late, and the distance is the delay. The example follows the Webb telescope as it unfolded in space. The team took extra time before stretching the sunshield, so that step ended two days late. Later steps made up a day, and the telescope reached its orbit one day after the plan. It's the best chart for a review after a project. While the work is still going on, progress bars say more.",
    bestFor: {
      intro: "It sets the plan against what happened and shows how much it slipped.",
      points: [
        "Projects: a review when the work is over",
        "Construction: the contract dates and the real ones",
        "Software: planned and actual release dates",
        "Suppliers: promised and actual deliveries",
        "Public works: a report to the council",
      ],
    },
  },
  "gantt-with-task-table": {
    description:
      "Here a small table sits to the left of the bars. It has the owner and the length of each task, so nobody has to point at a bar to find out who does it. The example is the last visit to the Hubble telescope in May 2009, with five spacewalks in five days. The table shows two pairs of astronauts taking turns. The longest walk was the fourth, 8 hours and 2 minutes. Every column you add takes space from the calendar, so two or three are enough. If people mostly sort and edit, they want a real grid next to the chart.",
    bestFor: {
      intro: "It answers who does what, and when, on one page.",
      points: [
        "Projects: a plan that goes out by email",
        "Events: the running order with names",
        "Construction: tasks with the company in charge",
        "Hospitals: operating rooms and their teams",
        "Agencies: jobs with a client and an owner",
      ],
    },
  },
  "gantt-with-critical-path": {
    description:
      "In every project some tasks can wait a little and others can't. The ones that can't form the critical path, and this chart draws it in red. Lose a day there, and you finish a day later. The example is Artemis II, on its way from the hangar to the Moon in 2026. A fuel leak and a helium fault both hit tasks on the red line, and the launch moved from February to April. The readiness review was done early and had a week to spare, which you see as the pale end of its bar. The path changes as work goes on, so check it every week.",
    bestFor: {
      intro: "It answers which delays will move the end date.",
      points: [
        "Construction: tasks that hold up everything after them",
        "Software: what blocks the release",
        "Factories: a shutdown that must end on time",
        "Events: things that must be ready on the day",
        "Shipbuilding: the order of work in the dock",
      ],
    },
  },
  "gantt-with-work-breakdown": {
    description:
      "Big projects are planned from the top: phases first, then the tasks inside each. This Gantt keeps that structure. Every row has a number such as 2.3 and the phases are bold. A table holds the dates and the owner. The example is Artemis I, the flight around the Moon in 2022, as it stood on 28 November. The outbound trip is complete, the orbit is 70% done and the way home hasn't started. You can read it like a spreadsheet and still see the calendar. It needs a wide screen. For a slide, show only the four phases and leave the tasks out.",
    bestFor: {
      intro: "It splits a big job into smaller ones and shows how each is doing.",
      points: [
        "Construction: a building by stage and trade",
        "Engineering: a machine by part",
        "Software: a product by module and feature",
        "Government: a program and its projects",
        "Events: a festival by area",
      ],
    },
  },
  "gantt-with-summary-tasks": {
    description:
      "Thin dark bars stand for whole phases, and the tasks hang below them. So you can read this chart twice: quickly along the summary bars, or slowly, task by task. Diamonds are single moments, such as a launch. Dotted lines lead from one task to the next, and a paler stretch is work still to come. The example is Artemis I, seen from the day it was farthest from Earth. The Moon had been passed a week before, and the return was still ahead. A chart with all of this needs patient readers. For a status update of two minutes, use the plain Gantt.",
    bestFor: {
      intro: "It shows the phases and the details of a plan in the same picture.",
      points: [
        "Projects: a plan for the steering group and the team",
        "Construction: floors and the work on each",
        "Software: epics and their stories",
        "Research: a grant with its work packages",
        "Product launches: teams and their tasks",
      ],
    },
  },
  "scrollable-gantt": {
    description:
      "A long plan doesn't fit on a screen, so this Gantt shows a part and lets you move. Scroll sideways for other days and down for other rows, and the text keeps its size. The example holds 24 sports of the Paris Olympics and shows twelve days at a time. Football and rugby start two days before the opening ceremony, while breaking gets only two days near the end. The bars can be dragged too. The price of scrolling is the overview. If your readers should see the whole season in one glance, use weeks on the axis and thinner rows, or show a summary first.",
    bestFor: {
      intro: "It shows what is on during these days, out of a plan that is far too long.",
      points: [
        "Events: a program with many stages",
        "HR: shifts for a large team",
        "Rentals: rooms and guests over the season",
        "Factories: orders for every machine",
        "Transport: vehicles and their trips",
      ],
    },
  },
  "serpentine-timeline": {
    description:
      "A timeline that turns around at the end of each row, like a queue at an airport. That way half a century fits into one picture without scrolling. Just follow the path, first to the right, then to the left. The example tells of firsts on Mount Everest, from Hillary and Tenzing in 1953 to 2001. Notice how the dots gather around 1980, when climbers began to look for harder ways up. Distances along the path are true, so gaps mean years without a first. With five or six events, a straight timeline is easier to follow.",
    bestFor: {
      intro: "It tells a long story in the order it happened.",
      points: [
        "Companies: milestones since the start",
        "Projects: what was delivered, and when",
        "Education: a century on one page",
        "Museums: a life or an era on a wall",
        "Medicine: the history of one patient",
      ],
    },
  },
  "network-waterfall": {
    description:
      "When a page is slow, web developers look at this picture. Every bar is a file. It starts when the browser asked for it, and its colors say what the time went into. The example is one recorded visit to the 1989 paper that proposed the Web. It took 631 milliseconds in all, and more than half of that went into making the connection. The four diagrams come together after that. Look for long gray and yellow parts, since those are waiting. One visit is only one visit. To judge a site, measure many and compare the medians.",
    bestFor: {
      intro: "It answers where the time goes while a page loads.",
      points: [
        "Web: which file holds up the page",
        "IT: the steps of a slow request",
        "Logistics: a delivery from order to door",
        "Hospitals: a visit from arrival to discharge",
        "Factories: waiting and working time of an order",
      ],
    },
  },
};

const express = require('express');
const exphbs = require('express-handlebars');

const app = express();
// Set this to the existing GA4 web stream ID in the hosting environment.
const analyticsId = process.env.GA_MEASUREMENT_ID || 'G-3SRKM0WMTZ';
app.locals.analyticsId = /^G-[A-Z0-9]+$/.test(analyticsId) ? analyticsId : '';
app.locals.analyticsDebug = process.env.GA_DEBUG === 'true';
app.engine('handlebars', exphbs.engine({
    defaultLayout: 'main',
    helpers: {
      // {{#if (eq page "about")}} … {{/if}} marks the current page in the nav
      eq: (a, b) => a === b,
      year: () => new Date().getFullYear(),
    },
}));
app.set('view engine', 'handlebars');
const port = process.env.PORT || 3000;
app.use(express.static('public'));
// One entry per page: route → view, nav key, <title> and meta description.
const pages = [
  {
    route: "/",
    view: "home",
    page: "home",
    title: "Yashika Lanjewar",
    description:
      "Front-end and hybrid mobile developer in Tokyo, and author of the poetry collection Seasons Between Us.",
  },
  {
    route: "/book",
    view: "book",
    page: "book",
    title: "Seasons Between Us — Yashika Lanjewar",
    description:
      "Seasons Between Us, a poetry collection by Yashika Lanjewar about love, longing, rupture, betrayal and letting go.",
  },
  {
    route: "/about",
    view: "about",
    page: "about",
    title: "About — Yashika Lanjewar",
    description:
      "Senior Analyst at Accenture Japan: front-end and hybrid mobile development in Angular, Ionic and TypeScript.",
  },
  {
    route: "/work",
    view: "work",
    page: "work",
    title: "Work — Yashika Lanjewar",
    description: "Personal projects by Yashika Lanjewar: ShigotoJP, Writer’s Journal and a digital wallet in progress.",
  },
  {
    route: "/photography",
    view: "photography",
    page: "photography",
    title: "Photography — Yashika Lanjewar",
    description: "Photographs of Tokyo and travel by Yashika Lanjewar.",
  },
  {
    route: "/contact",
    view: "contact",
    page: "contact",
    title: "Contact — Yashika Lanjewar",
    description: "Get in touch with Yashika Lanjewar about roles, collaborations, the book or photography.",
  },
];

pages.forEach(({ route, view, ...context }) => {
  app.get(route, (req, res) => res.render(view, context));
});

app.get('/', (req, res) => {
    res.render('home');
});

app.get('/about', (req, res)=>{
    res.render('about');
});

app.get('/contact', (req, res)=>{
    res.render('contact');
});

app.get('/photography', (req, res)=>{
    res.render('photography');
});
app.get('/book', (req, res)=>{
    res.render('book');
});
app.get('/work', (req, res)=>{
    res.render('work');
});
app.listen(port ,()=>{
    console.log(`port is running on ${port}`);
});

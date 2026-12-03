// Draws Pip on the 404 page. A file rather than inline code, so the site's CSP needs no inline-script exception.
import {mascot} from '/guide.js';
document.querySelector('.not-found-pip').innerHTML=mascot('wave');

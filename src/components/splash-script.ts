export const SPLASH_KEY = "tallymind:splash";

/**
 * Runs before paint on the home page. Shows the splash once per browser
 * session, never with reduced motion. The splash itself stays hidden in CSS
 * unless this sets data-splash, so repeat visits never see a flash.
 */
export const SPLASH_SCRIPT = `try{if(location.pathname==="/"&&!sessionStorage.getItem("${SPLASH_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.splash="1";setTimeout(function(){delete document.documentElement.dataset.splash},4000)}}catch(e){}`;

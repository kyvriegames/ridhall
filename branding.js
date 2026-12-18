
document.addEventListener('DOMContentLoaded', () => {

    // Find every RidHall branding container
    const brandContainers = document.querySelectorAll('.ridhall-brand');

    brandContainers.forEach(element => {

        // Create the logo
        const logo = document.createElement('img');

        logo.src = '/logo.png';
        logo.alt = 'RidHall Logo';
        logo.className = 'ridhall-logo';

        // Add the logo to the page
        element.prepend(logo);

    });

});

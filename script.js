// Generate particles
const particlesContainer = document.getElementById('particles');
const particleCount = 30;

for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    particle.style.left = Math.random() * 100 + '%';
    particle.style.top = Math.random() * 100 + '%';
    particle.style.animationDelay = Math.random() * 20 + 's';
    particle.style.animationDuration = (Math.random() * 10 + 15) + 's';
    particlesContainer.appendChild(particle);
}

// Active nav link on scroll
const sections = document.querySelectorAll('section');
const navLinks = document.querySelectorAll('nav a');

window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.clientHeight;
        if (scrollY >= sectionTop - 200) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href').slice(1) === current) {
            link.classList.add('active');
        }
    });
});

// Smooth scroll for navigation
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href').slice(1);
        const targetSection = document.getElementById(targetId);
        if (targetSection) {
            targetSection.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

// Add hover effect to project cards
const projectCards = document.querySelectorAll('.project-card');
projectCards.forEach(card => {
    card.addEventListener('mouseenter', () => {
        card.style.boxShadow = '0 20px 60px rgba(0, 255, 136, 0.1)';
    });
    card.addEventListener('mouseleave', () => {
        card.style.boxShadow = 'none';
    });
});

// Last.fm Integration
const LASTFM_API_KEY = 'c72dff4240c25f12b461bdbd24899407'; // ✅ Fixed: Added quotes
const LASTFM_USERNAME = 'chichiveh'; // ✅ Fixed: Added quotes

async function updateNowPlaying() {
    try {
        const response = await fetch(
            `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&user=${LASTFM_USERNAME}&api_key=${LASTFM_API_KEY}&format=json&limit=1`
        );
        
        const data = await response.json();
        
        if (data.recenttracks && data.recenttracks.track && data.recenttracks.track.length > 0) {
            const track = data.recenttracks.track[0];
            const isNowPlaying = track['@attr'] && track['@attr'].nowplaying === 'true';
            
            const spotifyInfo = document.getElementById('spotify-info');
            
            if (isNowPlaying) {
                // Currently playing
                spotifyInfo.innerHTML = `
                    <h4>NOW PLAYING</h4>
                    <p><strong>${track.name}</strong></p>
                    <p style="color: var(--text-secondary); font-size: 0.8rem; margin-top: 0.2rem;">
                        ${track.artist['#text']}
                    </p>
                `;
            } else {
                // Last played
                spotifyInfo.innerHTML = `
                    <h4>LAST PLAYED</h4>
                    <p><strong>${track.name}</strong></p>
                    <p style="color: var(--text-secondary); font-size: 0.8rem; margin-top: 0.2rem;">
                        ${track.artist['#text']}
                    </p>
                `;
            }
        } else {
            // No recent tracks
            document.getElementById('spotify-info').innerHTML = `
                <h4>NOW PLAYING</h4>
                <p>Currently Not Playing</p>
                <small style="color: var(--text-secondary);">Spotify</small>
            `;
        }
    } catch (error) {
        console.error('Error fetching Last.fm data:', error);
        document.getElementById('spotify-info').innerHTML = `
            <h4>NOW PLAYING</h4>
            <p>Currently Not Playing</p>
            <small style="color: var(--text-secondary);">Spotify</small>
        `;
    }
}

// Update immediately and then every 5 seconds
updateNowPlaying();
setInterval(updateNowPlaying, 5000);
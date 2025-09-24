const state = {
	token: null,
	user: null,
	currentSwapId: null,
};

function saveAuth(auth) {
	state.token = auth.token;
	state.user = auth.user;
	localStorage.setItem('token', state.token);
	localStorage.setItem('user', JSON.stringify(state.user));
	updateAuthUI();
}

function loadAuth() {
	const token = localStorage.getItem('token');
	const user = localStorage.getItem('user');
	if (token && user) {
		state.token = token;
		state.user = JSON.parse(user);
	}
	updateAuthUI();
	loadReviews(); // Load reviews after authentication
}

function updateAuthUI() {
		const authBar = document.getElementById('auth-bar');
		const userBar = document.getElementById('user-bar');
		const offerFormSection = document.getElementById('offerFormSection');
		const mySwapsSection = document.getElementById('mySwapsSection');
		const loginBtn = document.getElementById('loginBtn');
		const registerBtn = document.getElementById('registerBtn');
		const logoutBtn = document.getElementById('logoutBtn');
		const reviewsSectionCard = document.getElementById('reviewsSection');
		if (state.token) {
			if (reviewsSectionCard) reviewsSectionCard.classList.remove('hidden');
			authBar.classList.add('hidden');
			userBar.classList.remove('hidden');
			document.getElementById('userName').textContent = state.user.name;
			offerFormSection.classList.remove('hidden');
			mySwapsSection.classList.remove('hidden');
			if (loginBtn) loginBtn.style.display = 'none';
			if (registerBtn) registerBtn.style.display = 'none';
			if (logoutBtn) logoutBtn.style.display = '';
			loadMySwaps();
			loadReviews();
			loadOffers();
		} else {
			if (reviewsSectionCard) reviewsSectionCard.classList.add('hidden');
			userBar.classList.add('hidden');
			authBar.classList.remove('hidden');
			offerFormSection.classList.add('hidden');
			mySwapsSection.classList.add('hidden');
			if (loginBtn) loginBtn.style.display = '';
			if (registerBtn) registerBtn.style.display = '';
			if (logoutBtn) logoutBtn.style.display = 'none';
			loadOffers();
		}
// Load and display reviews for the current user
async function loadReviews() {
	const reviewsSection = document.getElementById('reviews');
	reviewsSection.innerHTML = '<div style="color: var(--muted);">Loading...</div>';
	if (!state.user) {
		reviewsSection.innerHTML = '<div style="color: var(--muted);">Login to see your reviews.</div>';
		return;
	}
	try {
		const reviews = await api(`/reviews/user/${state.user.id}`);
		if (!reviews.length) {
			reviewsSection.innerHTML = '<div style="color: var(--muted);">No reviews yet.</div>';
			return;
		}
		reviewsSection.innerHTML = '';
		reviews.forEach(r => {
			const div = document.createElement('div');
			div.className = 'offer';
			div.style.marginBottom = '10px';
			div.innerHTML = `
				<div style="display:flex;align-items:center;gap:8px;">
					<span style="color:var(--accent);font-size:1.2em;">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
					<span style="color:var(--muted);font-size:0.95em;">by ${r.reviewer_name}</span>
					<span style="color:var(--muted);font-size:0.9em;">${new Date(r.created_at).toLocaleDateString()}</span>
				</div>
				<div style="margin-top:4px;">${r.comment ? r.comment : '<span style=\'color:var(--muted);\'>(No comment)</span>'}</div>
			`;
			reviewsSection.appendChild(div);
		});
	} catch (err) {
		reviewsSection.innerHTML = '<div style="color: var(--muted);">Failed to load reviews.</div>';
	}
}
}

async function api(path, options = {}) {
	options.headers = options.headers || {};
	options.headers['Content-Type'] = 'application/json';
	if (state.token) options.headers['Authorization'] = 'Bearer ' + state.token;
	const res = await fetch('/api' + path, options);
	if (!res.ok) {
		let msg = 'Request failed';
		try { const data = await res.json(); msg = data.message || msg; } catch {}
		throw new Error(msg);
	}
	return res.json();
}

function openAuthModal(type) {
	const section = document.getElementById('authSection');
	section.classList.remove('hidden');
	section.innerHTML = `
		<div class="modal-content">
			<h3>${type === 'login' ? 'Login' : 'Register'}</h3>
			<form id="authForm">
				${type === 'register' ? '<input name="name" placeholder="Name" required />' : ''}
				<input name="email" placeholder="Email" type="email" required />
				<input name="password" placeholder="Password" type="password" required />
				${type === 'register' ? '<input name="community" placeholder="Community (e.g., Company/Hub)" required />' : ''}
				<button type="submit">${type === 'login' ? 'Login' : 'Create account'}</button>
			</form>
			<button id="closeAuth">Close</button>
		</div>
	`;
	section.querySelector('#closeAuth').onclick = () => section.classList.add('hidden');
	section.querySelector('#authForm').onsubmit = async (e) => {
		e.preventDefault();
		const data = Object.fromEntries(new FormData(e.target).entries());
		try {
			const res = await api(`/auth/${type}`, { method: 'POST', body: JSON.stringify(data) });
			saveAuth(res);
			section.classList.add('hidden');
		} catch (err) { alert(err.message); }
	};
}

async function loadOffers() {
	try {
		const offers = await api('/offers');
		const container = document.getElementById('offers');
		container.innerHTML = '';
		offers.forEach((o) => {
			const div = document.createElement('div');
			div.className = 'offer';
			let imgHtml = '';
			if (o.image_url) {
				imgHtml = `<img src="${o.image_url.startsWith('http') ? o.image_url : '/' + o.image_url.replace(/^\/+/, '')}" alt="${o.title}" style="width:100%;max-height:180px;object-fit:cover;border-radius:8px 8px 0 0;margin-bottom:8px;">`;
			}
			div.innerHTML = `
				${imgHtml}
				<h3>${o.title}</h3>
				<small>By ${o.user_name} • ${o.community} • Portions: ${o.portions_available}</small>
				<p>${o.description || ''}</p>
				<small>Pickup: ${o.location} • Ready: ${o.ready_date?.slice(0,10)}</small>
				${state.token && state.user.id !== o.user_id && o.portions_available > 0 ? '<button class="swapBtn">Request Swap</button>' : ''}
			`;
			if (state.token && state.user.id !== o.user_id && o.portions_available > 0) {
				div.querySelector('.swapBtn').onclick = async () => {
					try {
						await api('/swaps', { method: 'POST', body: JSON.stringify({ offer_id: o.id }) });
						alert('Swap requested');
						loadMySwaps();
					} catch (err) { alert(err.message); }
				};
			}
			container.appendChild(div);
		});
	} catch (err) { console.error(err); }
}

async function loadMySwaps() {
	if (!state.token) return;
	try {
		const swaps = await api('/swaps/mine');
		const container = document.getElementById('mySwaps');
		container.innerHTML = '';
		swaps.forEach((s) => {
			const youAreOwner = s.offer_owner_id === state.user.id;
			const div = document.createElement('div');
			div.className = 'offer';
			div.innerHTML = `
				<h3>${s.title}</h3>
				<p>Status: ${s.status}</p>
				<div class="row">
					${youAreOwner && s.status === 'pending' ? '<button class="acceptBtn">Accept</button>' : ''}
					${youAreOwner && s.status === 'pending' ? '<button class="rejectBtn">Reject</button>' : ''}
					${s.status === 'accepted' ? '<button class="channelBtn">Open Channel</button>' : ''}
					${s.status === 'accepted' ? '<button class="reviewBtn">Leave Review</button>' : ''}
				</div>
			`;
			if (youAreOwner && s.status === 'pending') {
				div.querySelector('.acceptBtn').onclick = async () => { try { await api(`/swaps/${s.id}/accept`, { method: 'POST' }); loadOffers(); loadMySwaps(); } catch (e) { alert(e.message); } };
				div.querySelector('.rejectBtn').onclick = async () => { try { await api(`/swaps/${s.id}/reject`, { method: 'POST' }); loadMySwaps(); } catch (e) { alert(e.message); } };
			}
			if (s.status === 'accepted') {
				div.querySelector('.channelBtn').onclick = () => openChannel(s.id);
				div.querySelector('.reviewBtn').onclick = () => openReviewModal(s.id);
			}
			container.appendChild(div);
		});
	} catch (err) { console.error(err); }
}

function openReviewModal(swapId) {
	const section = document.getElementById('authSection');
	section.classList.remove('hidden');
	section.innerHTML = `
		<div class="modal-content">
			<h3>Leave a Review</h3>
			<form id="reviewForm">
				<input name="rating" type="number" min="1" max="5" placeholder="Rating (1-5)" required />
				<textarea name="comment" placeholder="Constructive feedback"></textarea>
				<button type="submit">Submit</button>
			</form>
			<button id="closeAuth">Close</button>
		</div>`;
	section.querySelector('#closeAuth').onclick = () => section.classList.add('hidden');
	section.querySelector('#reviewForm').onsubmit = async (e) => {
		e.preventDefault();
		const data = Object.fromEntries(new FormData(e.target).entries());
		try {
			await api('/reviews', { method: 'POST', body: JSON.stringify({ swap_id: swapId, rating: Number(data.rating), comment: data.comment }) });
			alert('Review submitted');
			section.classList.add('hidden');
		} catch (err) { alert(err.message); }
	};
}

function openChannel(swapId) {
	state.currentSwapId = swapId;
	const modal = document.getElementById('channelModal');
	modal.classList.remove('hidden');
	modal.querySelector('#closeChannel').onclick = () => modal.classList.add('hidden');
	const form = document.getElementById('messageForm');
	const input = document.getElementById('messageInput');
	form.onsubmit = async (e) => {
		e.preventDefault();
		try {
			await api(`/swaps/${state.currentSwapId}/messages`, { method: 'POST', body: JSON.stringify({ content: input.value }) });
			input.value = '';
			loadMessages();
		} catch (err) { alert(err.message); }
	};
	loadMessages();
}

async function loadMessages() {
	if (!state.currentSwapId) return;
	try {
		const msgs = await api(`/swaps/${state.currentSwapId}/messages`);
		const container = document.getElementById('messages');
		container.innerHTML = '';
		msgs.forEach((m) => {
			const div = document.createElement('div');
			div.className = 'message';
			div.textContent = `${m.sender_name}: ${m.content}`;
			container.appendChild(div);
		});
		container.scrollTop = container.scrollHeight;
	} catch (err) { console.error(err); }
}

function bindUI() {
	document.getElementById('loginBtn').onclick = () => openAuthModal('login');
	document.getElementById('registerBtn').onclick = () => openAuthModal('register');
	document.getElementById('logoutBtn').onclick = () => {
		localStorage.clear();
		state.token = null;
		state.user = null;
		// Hide user bar, clear userName, and hide logout button immediately
		const userBar = document.getElementById('user-bar');
		const userName = document.getElementById('userName');
		const logoutBtn = document.getElementById('logoutBtn');
		if (userBar) userBar.classList.add('hidden');
		if (userName) userName.textContent = '';
		if (logoutBtn) logoutBtn.style.display = 'none';
		updateAuthUI();
	};
	// Image preview for offer form
	const offerImageInput = document.getElementById('offerImage');
	const offerImagePreview = document.getElementById('offerImagePreview');
	if (offerImageInput && offerImagePreview) {
		offerImageInput.onchange = (e) => {
			const file = e.target.files[0];
			if (file) {
				const reader = new FileReader();
				reader.onload = (ev) => {
					offerImagePreview.innerHTML = `<img src="${ev.target.result}" alt="Preview" style="max-width:100%;max-height:160px;border-radius:8px;box-shadow:0 2px 8px #0002;">`;
				};
				reader.readAsDataURL(file);
			} else {
				offerImagePreview.innerHTML = '';
			}
		};
	}

	document.getElementById('offerForm').onsubmit = async (e) => {
		e.preventDefault();
		const form = e.target;
		const formData = new FormData(form);
		try {
			const res = await fetch('/api/offers', {
				method: 'POST',
				headers: state.token ? { 'Authorization': 'Bearer ' + state.token } : {},
				body: formData
			});
			if (!res.ok) {
				let msg = 'Request failed';
				try { const data = await res.json(); msg = data.message || msg; } catch {}
				throw new Error(msg);
			}
			form.reset();
			if (offerImagePreview) offerImagePreview.innerHTML = '';
			loadOffers();
		} catch (err) { alert(err.message); }
	};
}

window.addEventListener('load', () => { bindUI(); loadAuth(); loadOffers(); });

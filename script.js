/* ============================================================
   ÉTAPE 1 — CONFIGURATION ET ÉLÉMENTS HTML
   ============================================================ */

const worksUrl = "http://localhost:5678/api/works";
const categoriesUrl = "http://localhost:5678/api/categories";
const loginUrl = "http://localhost:5678/api/users/login";

// Galerie publique
const gallery = document.querySelector(".gallery");
const filters = document.querySelector(".filters");

// Session administrateur
const authLink = document.querySelector("#auth-link");
const editProjectsButton = document.querySelector(".edit-projects-button");

// Modale
const projectsModal = document.querySelector("#projects-modal");
const modalTitle = document.querySelector("#modal-title");
const modalGallery = document.querySelector(".modal-gallery");
const modalMessage = document.querySelector(".modal-message");
const modalGalleryView = document.querySelector(".modal-gallery-view");
const addPhotoButton = document.querySelector(".modal-add-photo");
const addPhotoView = document.querySelector(".modal-add-photo-view");
const backToGalleryButton = document.querySelector(".modal-back-to-gallery");
const addPhotoForm = document.querySelector(".add-photo-form");
const addPhotoMessage = document.querySelector(".add-photo-message");
const photoCategorySelect = document.querySelector("#photo-category");

// Aperçu de l'image
const photoImageInput = document.querySelector("#photo-image");
const photoPreview = document.querySelector(".photo-upload__preview");
const photoUploadIcon = document.querySelector(".photo-upload > i");
const photoUploadButton = document.querySelector(".photo-upload__button");
const photoUploadHint = document.querySelector(".photo-upload__hint");

// Formulaire de connexion
const loginForm = document.querySelector("section#contact form");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const loginMessage = document.querySelector("#login-message");

// Liste des projets récupérée depuis l'API
// Cette source unique permet de reconstruire les deux galeries après une modification.
let works = [];
let categories = [];


/* ============================================================
   ÉTAPE 2 — GESTION DE LA SESSION ADMINISTRATEUR
   ============================================================ */

function showEditBar() {
	const bar = document.createElement("div");
	bar.className = "edit-mode-bar";

	const content = document.createElement("div");
	content.className = "edit-mode-bar__content";

	const icon = document.createElement("i");
	icon.className = "fa-regular fa-pen-to-square";
	icon.setAttribute("aria-hidden", "true");

	const label = document.createElement("span");
	label.textContent = "Mode édition";

	content.append(icon, label);
	bar.append(content);
	document.body.prepend(bar);
}

function setupAdminSession() {
	if (!authLink) {
		return;
	}

	try {
		// La présence du jeton active les outils d'administration sur la page d'accueil.
		const token = localStorage.getItem("token");
		if (!token) {
			return;
		}

		showEditBar();

		if (filters) {
			filters.hidden = true;
		}

		if (editProjectsButton) {
			editProjectsButton.hidden = false;
			editProjectsButton.addEventListener("click", openProjectsModal);
		}

		authLink.textContent = "logout";
		authLink.href = "#";
		authLink.addEventListener("click", logout);
	} catch (error) {
		console.error("Impossible de lire la session :", error);
	}
}

function openProjectsModal() {
	if (projectsModal) {
		projectsModal.showModal();
	}
}

function logout(event) {
	event.preventDefault();

	try {
		// Le lien redevient un lien de navigation après la déconnexion.
		localStorage.removeItem("token");
		localStorage.removeItem("userId");
		document.querySelector(".edit-mode-bar")?.remove();

		if (filters) {
			filters.hidden = false;
		}

		if (editProjectsButton) {
			editProjectsButton.hidden = true;
		}

		if (projectsModal && projectsModal.open) {
			projectsModal.close();
		}

		authLink.textContent = "login";
		authLink.href = "./login.html";
		authLink.removeEventListener("click", logout);
	} catch (error) {
		console.error("Impossible de supprimer la session :", error);
	}
}


/* ============================================================
   ÉTAPE 3 — CHARGEMENT DES PROJETS DEPUIS L'API
   ============================================================ */

async function displayWorks() {
	try {
		// Les projets sont chargés une fois, puis affichés dans les vues publique et admin.
		const response = await fetch(worksUrl);
		if (!response.ok) {
			throw new Error(`Erreur HTTP ${response.status}`);
		}

		works = await response.json();
		if (!Array.isArray(works)) {
			throw new Error("La réponse de l'API n'est pas une liste de travaux.");
		}

		renderPublicGallery(getSelectedFilter());
		renderModalGallery();
	} catch (error) {
		console.error("Impossible de charger les travaux :", error);
		if (!gallery) {
			return;
		}

		const message = document.createElement("p");
		message.setAttribute("role", "alert");
		message.textContent = "Les projets ne peuvent pas être chargés. Vérifiez que le serveur backend est démarré.";
		gallery.replaceChildren(message);
	}
}

async function displayCategories() {
	try {
		const response = await fetch(categoriesUrl);
		if (!response.ok) {
			throw new Error(`Erreur HTTP ${response.status}`);
		}

		const result = await response.json();
		if (!Array.isArray(result) || result.some(function (category) {
			return !category || category.id == null || typeof category.name !== "string";
		})) {
			throw new Error("La réponse de l'API n'est pas une liste de catégories valide.");
		}

		categories = result;
		renderCategoryMenus();
	} catch (error) {
		console.error("Impossible de charger les catégories :", error);
		if (filters) {
			const message = document.createElement("p");
			message.className = "filters-error";
			message.setAttribute("role", "alert");
			message.textContent = "Les catégories ne peuvent pas être chargées.";
			filters.append(message);
		}
		if (addPhotoMessage) {
			addPhotoMessage.textContent = "Les catégories ne peuvent pas être chargées.";
		}
	}
}


/* ============================================================
   ÉTAPE 4 — AFFICHAGE DES GALERIES
   ============================================================ */

function renderCategoryMenus() {
	const selectedFilter = getSelectedFilter();

	if (filters) {
		const allButton = document.createElement("button");
		allButton.type = "button";
		allButton.dataset.filter = "all";
		allButton.setAttribute("aria-pressed", String(selectedFilter === "all"));
		allButton.textContent = "Tous";

		const categoryButtons = categories.map(function (category) {
			const button = document.createElement("button");
			button.type = "button";
			button.dataset.filter = String(category.id);
			button.setAttribute(
				"aria-pressed",
				String(String(category.id) === selectedFilter)
			);
			button.textContent = category.name;
			return button;
		});

		filters.replaceChildren(allButton, ...categoryButtons);
		renderPublicGallery(selectedFilter);
	}

	if (photoCategorySelect) {
		const placeholder = document.createElement("option");
		placeholder.value = "";
		placeholder.textContent = "Choisir une catégorie";

		const categoryOptions = categories.map(function (category) {
			const option = document.createElement("option");
			option.value = String(category.id);
			option.textContent = category.name;
			return option;
		});

		photoCategorySelect.replaceChildren(placeholder, ...categoryOptions);
	}
}

function getSelectedFilter() {
	const selectedFilter = document.querySelector('.filters button[aria-pressed="true"]');
	return selectedFilter ? selectedFilter.dataset.filter : "all";
}

function renderPublicGallery(categoryId = "all") {
	if (!gallery) {
		return;
	}

	// Le filtre compare des chaînes, car les valeurs des boutons HTML sont des chaînes.
	const filteredWorks = categoryId === "all"
		? works
		: works.filter(function (work) {
			return String(work.categoryId) === categoryId;
		});

	gallery.replaceChildren();

	filteredWorks.forEach(function (work) {
		const figure = document.createElement("figure");
		const image = document.createElement("img");
		const caption = document.createElement("figcaption");

		image.src = work.imageUrl;
		image.alt = work.title;
		// textContent insère le titre comme texte, sans interpréter de balisage HTML.
		caption.textContent = work.title;

		figure.append(image, caption);
		gallery.append(figure);
	});
}

function renderModalGallery() {
	if (!modalGallery) {
		return;
	}

	// La galerie admin reprend les mêmes données et ajoute une action de suppression par projet.
	modalGallery.replaceChildren();

	works.forEach(function (work) {
		const figure = document.createElement("figure");
		const image = document.createElement("img");
		const deleteButton = document.createElement("button");
		const deleteIcon = document.createElement("i");

		image.src = work.imageUrl;
		image.alt = work.title;

		deleteButton.type = "button";
		deleteButton.className = "delete-photo-button";
		deleteButton.setAttribute("aria-label", `Supprimer ${work.title}`);
		deleteButton.title = "Supprimer cette photo";

		deleteIcon.className = "fa-solid fa-trash-can";
		deleteIcon.setAttribute("aria-hidden", "true");
		deleteButton.append(deleteIcon);

		deleteButton.addEventListener("click", function () {
			deleteWork(work.id, deleteButton);
		});

		figure.append(image, deleteButton);
		modalGallery.append(figure);
	});
}


/* ============================================================
   ÉTAPE 5 — FILTRES DE LA GALERIE
   ============================================================ */

function setupFilters() {
	if (!gallery || !filters) {
		return;
	}

	filters.addEventListener("click", function (event) {
		if (!(event.target instanceof Element)) {
			return;
		}

		const button = event.target.closest("button[data-filter]");
		if (!button || !filters.contains(button)) {
			return;
		}

		// aria-pressed garde l'état visuel et accessible synchronisé avec le filtre actif.
		filters.querySelectorAll("button[data-filter]").forEach(function (filterButton) {
			filterButton.setAttribute("aria-pressed", String(filterButton === button));
		});

		renderPublicGallery(button.dataset.filter);
	});
}


/* ============================================================
   ÉTAPE 6 — NAVIGATION DANS LA MODALE
   ============================================================ */

function showAddPhotoView() {
	// La modale conserve son enveloppe et ne remplace que son contenu principal.
	modalGalleryView.hidden = true;
	addPhotoView.hidden = false;
	backToGalleryButton.hidden = false;
	modalTitle.textContent = "Ajout photo";
}

function showModalGalleryView() {
	addPhotoView.hidden = true;
	modalGalleryView.hidden = false;
	backToGalleryButton.hidden = true;
	modalTitle.textContent = "Galerie photo";
}

function resetPhotoPreview() {
	if (photoPreview) {
		photoPreview.removeAttribute("src");
		photoPreview.hidden = true;
	}
	if (photoUploadIcon) {
		photoUploadIcon.hidden = false;
	}
	if (photoUploadButton) {
		photoUploadButton.hidden = false;
		photoUploadButton.textContent = "+ Ajouter photo";
	}
	if (photoUploadHint) {
		photoUploadHint.hidden = false;
	}
}

function setupModalNavigation() {
	if (!addPhotoButton || !modalGalleryView || !addPhotoView
		|| !backToGalleryButton || !modalTitle) {
		return;
	}

	addPhotoButton.addEventListener("click", showAddPhotoView);
	backToGalleryButton.addEventListener("click", showModalGalleryView);
}

function setupModalDismissal() {
	if (!projectsModal) {
		return;
	}

	projectsModal.addEventListener("click", function (event) {
		// Un clic sur le dialogue peut venir de son arrière-plan ou de son espace intérieur.
		if (event.target !== projectsModal) {
			return;
		}

		const bounds = projectsModal.getBoundingClientRect();
		// On ferme uniquement si le clic est réellement en dehors des limites du dialogue.
		const isOutside = event.clientX < bounds.left || event.clientX > bounds.right
			|| event.clientY < bounds.top || event.clientY > bounds.bottom;

		if (isOutside) {
			projectsModal.close();
		}
	});
}

function setupPhotoPreview() {
	if (!photoImageInput || !photoPreview || !photoUploadIcon
		|| !photoUploadButton || !photoUploadHint) {
		return;
	}

	photoImageInput.addEventListener("change", function () {
		const selectedFile = photoImageInput.files[0];
		if (!selectedFile) {
			resetPhotoPreview();
			return;
		}

		resetPhotoPreview();

		const reader = new FileReader();
		reader.addEventListener("load", function () {
			// Ignore le résultat si un autre fichier a été choisi pendant la lecture.
			if (photoImageInput.files[0] !== selectedFile) {
				return;
			}
			if (typeof reader.result !== "string") {
				console.error("Impossible de lire l'aperçu de la photo sélectionnée.");
				return;
			}

			photoPreview.src = reader.result;
			photoPreview.hidden = false;
			photoUploadIcon.hidden = true;
			photoUploadButton.hidden = true;
			photoUploadHint.hidden = true;
		});

		reader.addEventListener("error", function () {
			if (photoImageInput.files[0] !== selectedFile) {
				return;
			}

			console.error("Impossible de lire le fichier sélectionné pour l'aperçu :", reader.error);
			if (addPhotoMessage) {
				addPhotoMessage.textContent = "L'aperçu de la photo n'a pas pu être chargé.";
			}
		});

		reader.readAsDataURL(selectedFile);
	});
}


/* ============================================================
   ÉTAPE 7 — AJOUT D'UNE PHOTO
   ============================================================ */

function validateImage(imageFile) {
	// Vérification côté interface avant l'envoi ; le serveur reste responsable de sa validation.
	if (!["image/jpeg", "image/png"].includes(imageFile.type)) {
		throw new Error("Choisissez une image au format JPG ou PNG.");
	}
	if (imageFile.size > 4 * 1024 * 1024) {
		throw new Error("L'image ne doit pas dépasser 4 Mo.");
	}
}

async function addPhoto(event) {
	event.preventDefault();

	if (addPhotoMessage) {
		addPhotoMessage.textContent = "";
	}

	const submitButton = addPhotoForm.querySelector(".modal-validate-photo");
	if (submitButton) {
		submitButton.disabled = true;
	}

	try {
		const token = localStorage.getItem("token");
		if (!token) {
			throw new Error("Vous devez être connecté pour ajouter une photo.");
		}

		const imageInput = addPhotoForm.querySelector("#photo-image");
		if (!imageInput || !imageInput.files.length) {
			throw new Error("Choisissez une image.");
		}

		const titleInput = addPhotoForm.querySelector("#photo-title");
		if (!titleInput) {
			throw new Error("Le champ titre est introuvable.");
		}
		titleInput.value = titleInput.value.trim();
		if (!titleInput.value) {
			throw new Error("Indiquez un titre.");
		}

		validateImage(imageInput.files[0]);

		const response = await fetch(worksUrl, {
			method: "POST",
			headers: { Authorization: `Bearer ${token}` },
			// FormData envoie l'image et les champs au format multipart attendu par l'API.
			body: new FormData(addPhotoForm)
		});
		if (!response.ok) {
			throw new Error(`L'ajout de la photo a échoué (erreur HTTP ${response.status}).`);
		}

		const newWork = await response.json();
		if (!newWork || newWork.id == null || !newWork.imageUrl) {
			throw new Error("La réponse du serveur ne contient pas la photo ajoutée.");
		}

		works.push(newWork);
		// Après confirmation de l'API, les deux galeries sont synchronisées avec la nouvelle liste.
		renderPublicGallery(getSelectedFilter());
		renderModalGallery();

		addPhotoForm.reset();
		resetPhotoPreview();
		showModalGalleryView();

		if (modalMessage) {
			modalMessage.textContent = "La photo a été ajoutée.";
		}
	} catch (error) {
		console.error("Impossible d'ajouter la photo :", error);
		if (addPhotoMessage) {
			addPhotoMessage.textContent = error.message || "L'ajout de la photo a échoué.";
		}
	} finally {
		if (submitButton) {
			submitButton.disabled = false;
		}
	}
}


/* ============================================================
   ÉTAPE 8 — SUPPRESSION D'UNE PHOTO
   ============================================================ */

async function deleteWork(workId, button) {
	button.disabled = true;
	if (modalMessage) {
		modalMessage.textContent = "";
	}

	try {
		const token = localStorage.getItem("token");
		if (!token) {
			throw new Error("Vous devez être connecté pour supprimer une photo.");
		}

		const response = await fetch(`${worksUrl}/${workId}`, {
			method: "DELETE",
			headers: { Authorization: `Bearer ${token}` }
		});
		if (!response.ok) {
			throw new Error(`Erreur HTTP ${response.status}`);
		}

		works = works.filter(function (work) {
			return work.id !== workId;
		});

		// L'interface n'est mise à jour qu'après la confirmation de la suppression par l'API.
		renderPublicGallery(getSelectedFilter());
		renderModalGallery();

		if (modalMessage) {
			modalMessage.textContent = "La photo a été supprimée.";
		}
	} catch (error) {
		console.error("Impossible de supprimer la photo :", error);
		if (modalMessage) {
			modalMessage.textContent = error.message || "La suppression de la photo a échoué.";
		}
	} finally {
		button.disabled = false;
	}
}


/* ============================================================
   ÉTAPE 9 — CONNEXION ADMINISTRATEUR
   ============================================================ */

async function login(event) {
	event.preventDefault();
	loginMessage.textContent = "";
	emailInput.value = emailInput.value.trim();

	// Distinguer une erreur réseau d'une réponse HTTP permet d'afficher un message adapté.
	let response;
	try {
		response = await fetch(loginUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				email: emailInput.value,
				password: passwordInput.value
			})
		});
	} catch (error) {
		console.error("Impossible de joindre l'API de connexion :", error);
		loginMessage.textContent = "Le serveur est inaccessible. Vérifiez que le backend est démarré.";
		return;
	}

	let result;
	try {
		result = await response.json();
	} catch (error) {
		console.error("La réponse de l'API de connexion est invalide :", error);
		loginMessage.textContent = "La réponse du serveur est invalide. Réessayez plus tard.";
		return;
	}

	if (!response.ok) {
		loginMessage.textContent = response.status === 401 || response.status === 404
			? "Adresse e-mail ou mot de passe incorrect."
			: "La connexion a échoué. Réessayez plus tard.";
		return;
	}

	if (!result || typeof result.token !== "string" || !result.token || result.userId == null) {
		console.error("La réponse de connexion ne contient pas le jeton ou l'identifiant utilisateur attendu.");
		loginMessage.textContent = "La réponse du serveur est incomplète. Réessayez plus tard.";
		return;
	}

	try {
		// Le jeton est conservé pour authentifier les futures actions d'administration.
		localStorage.setItem("token", result.token);
		localStorage.setItem("userId", result.userId);
	} catch (error) {
		console.error("Impossible d'enregistrer la session :", error);
		loginMessage.textContent = "La connexion a réussi, mais la session n'a pas pu être enregistrée.";
		return;
	}

	window.location.href = "./index.html";
}

function setupLoginForm() {
	if (!loginForm || !emailInput || !passwordInput || !loginMessage) {
		return;
	}

	loginForm.addEventListener("submit", login);
}


/* ============================================================
   ÉTAPE 10 — DÉMARRAGE DU SCRIPT
   ============================================================ */

function initialize() {
	// Le script est partagé par index.html et login.html ; chaque fonction vérifie ses éléments.
	setupAdminSession();
	setupFilters();
	setupModalNavigation();
	setupModalDismissal();
	setupPhotoPreview();

	if (addPhotoForm) {
		addPhotoForm.addEventListener("submit", addPhoto);
	}

	setupLoginForm();

	if (gallery) {
		displayWorks();
		displayCategories();
	}
}

initialize();

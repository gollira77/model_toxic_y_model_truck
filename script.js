document.addEventListener('DOMContentLoaded', () => {
  // ==========================================================================
  // STATE & VARIABLES
  // ==========================================================================
  let toxicityModel = null;
  let mobilenetModel = null;

  // DOM Elements - Status Bar
  const statusTfjs = document.getElementById('status-tfjs');
  const statusToxicity = document.getElementById('status-toxicity');
  const statusMobilenet = document.getElementById('status-mobilenet');

  // DOM Elements - Toxicity Classifier
  const toxicityInput = document.getElementById('toxicity-input');
  const btnAnalyzeToxic = document.getElementById('btn-analyze-toxic');
  const presetBtns = document.querySelectorAll('.preset-btn');
  const toxicPlaceholder = document.getElementById('toxic-placeholder');
  const toxicResultsContent = document.getElementById('toxic-results-content');
  const toxicAlert = document.getElementById('toxic-alert');
  const toxicAlertText = document.getElementById('toxic-alert-text');
  const toxicityTableBody = document.getElementById('toxicity-table-body');

  // DOM Elements - Truck Alert
  const imageInput = document.getElementById('image-input');
  const imagePreview = document.getElementById('image-preview');
  const imageDropZone = document.getElementById('image-drop-zone');
  const presetImgBtns = document.querySelectorAll('.preset-img-btn');
  const btnAnalyzeTruck = document.getElementById('btn-analyze-truck');
  const truckAlertBanner = document.getElementById('truck-alert-banner');
  const truckPlaceholder = document.getElementById('truck-placeholder');
  const truckResultsContent = document.getElementById('truck-results-content');
  const predictionsContainer = document.getElementById('predictions-container');

  // ==========================================================================
  // INITIALIZE TENSORFLOW.JS & MODELS
  // ==========================================================================
  function initModels() {
    // 1. Check if tfjs is loaded
    if (typeof tf !== 'undefined') {
      updateStatus(statusTfjs, 'ready', `v${tf.version.tfjs}`);
    } else {
      updateStatus(statusTfjs, 'error', 'Error de Carga');
      console.error('TensorFlow.js is not loaded.');
      return;
    }

    // 2. Load Toxicity Model (threshold = 0.5)
    updateStatus(statusToxicity, 'loading', 'Cargando Modelo...');
    toxicity.load(0.5)
      .then((model) => {
        toxicityModel = model;
        updateStatus(statusToxicity, 'ready', 'Listo');
        btnAnalyzeToxic.disabled = false;
        console.log('Toxicity model loaded.');
      })
      .catch((err) => {
        updateStatus(statusToxicity, 'error', 'Error al cargar');
        console.error('Error loading Toxicity model:', err);
      });

    // 3. Load MobileNet Model
    updateStatus(statusMobilenet, 'loading', 'Cargando Modelo...');
    mobilenet.load()
      .then((model) => {
        mobilenetModel = model;
        updateStatus(statusMobilenet, 'ready', 'Listo');
        btnAnalyzeTruck.disabled = false;
        console.log('MobileNet model loaded.');
      })
      .catch((err) => {
        updateStatus(statusMobilenet, 'error', 'Error al cargar');
        console.error('Error loading MobileNet model:', err);
      });
  }

  // Helper to update status bar items
  function updateStatus(element, state, text) {
    const icon = element.querySelector('.status-icon');
    const label = element.querySelector('strong');
    
    // Remove all classes first
    icon.className = 'status-icon';
    label.className = '';
    element.classList.remove('ready');

    if (state === 'loading') {
      icon.className = 'fa-solid fa-circle-notch fa-spin status-icon';
      label.className = 'state-loading';
      label.textContent = text;
    } else if (state === 'ready') {
      icon.className = 'fa-solid fa-circle-check status-icon';
      label.className = 'state-ready';
      label.textContent = text;
      element.classList.add('ready');
    } else if (state === 'error') {
      icon.className = 'fa-solid fa-circle-xmark status-icon';
      label.className = 'state-error';
      label.textContent = text;
    }
  }

  // ==========================================================================
  // TOXICITY CLASSIFIER LOGIC
  // ==========================================================================
  
  // Quick Presets
  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      toxicityInput.value = btn.getAttribute('data-text');
      // Subtle focus animation
      toxicityInput.focus();
    });
  });

  // Analyze Action
  btnAnalyzeToxic.addEventListener('click', async () => {
    if (!toxicityModel) return;

    const text = toxicityInput.value.trim();
    if (!text) {
      alert('Por favor, escribe algún texto para analizar.');
      return;
    }

    // Set Loading State
    btnAnalyzeToxic.disabled = true;
    const originalText = btnAnalyzeToxic.innerHTML;
    btnAnalyzeToxic.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Analizando...';
    
    try {
      // toxicity model expects array of strings
      const predictions = await toxicityModel.classify([text]);
      displayToxicityResults(predictions);
    } catch (error) {
      console.error('Error classifying text:', error);
      alert('Ocurrió un error al clasificar el texto.');
    } finally {
      // Restore Button State
      btnAnalyzeToxic.disabled = false;
      btnAnalyzeToxic.innerHTML = originalText;
    }
  });

  function displayToxicityResults(predictions) {
    // Hide placeholder, show content
    toxicPlaceholder.classList.add('hidden');
    toxicResultsContent.classList.remove('hidden');

    // Clean table
    toxicityTableBody.innerHTML = '';
    
    let isOverallToxic = false;

    // Toxicity labels map to nice Spanish names
    const labelTranslations = {
      'identity_attack': 'Ataque de Identidad',
      'insult': 'Insulto',
      'obscene': 'Obscenidad',
      'severe_toxicity': 'Toxicidad Grave',
      'sexual_explicit': 'Contenido Sexual Explícito',
      'threat': 'Amenaza',
      'toxicity': 'Toxicidad General'
    };

    predictions.forEach(prediction => {
      const label = prediction.label;
      const displayName = labelTranslations[label] || label;
      
      // prediction.results is an array representing results for each input string.
      // Since we sent exactly 1 string, we check the first index.
      const resultObj = prediction.results[0];
      const isMatch = resultObj.match;
      
      // Calculate probability of being positive (index 1)
      const probTrue = resultObj.probabilities[1];
      const confidencePercent = Math.round(probTrue * 100);
      
      if (isMatch) {
        isOverallToxic = true;
      }

      // Create row elements
      const tr = document.createElement('tr');
      
      // Label name cell
      const tdLabel = document.createElement('td');
      tdLabel.style.fontWeight = '500';
      tdLabel.textContent = displayName;
      tr.appendChild(tdLabel);

      // Status badge cell
      const tdStatus = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `status-badge ${isMatch ? 'badge-toxic' : 'badge-safe'}`;
      badge.textContent = isMatch ? 'Tóxico' : 'Seguro';
      tdStatus.appendChild(badge);
      tr.appendChild(tdStatus);

      // Confidence progress bar cell
      const tdConfidence = document.createElement('td');
      tdConfidence.className = 'col-prob';
      
      const wrapper = document.createElement('div');
      wrapper.className = 'confidence-wrapper';

      const valSpan = document.createElement('span');
      valSpan.className = 'confidence-val';
      valSpan.textContent = `${confidencePercent}%`;

      const barBg = document.createElement('div');
      barBg.className = 'confidence-bar-bg';

      const barFill = document.createElement('div');
      barFill.className = `confidence-bar-fill ${isMatch ? 'toxic-fill' : 'safe-fill'}`;
      barFill.style.width = `${confidencePercent}%`;

      barBg.appendChild(barFill);
      wrapper.appendChild(valSpan);
      wrapper.appendChild(barBg);
      tdConfidence.appendChild(wrapper);
      tr.appendChild(tdConfidence);

      toxicityTableBody.appendChild(tr);
    });

    // Update Overall Warning Banner
    if (isOverallToxic) {
      toxicAlert.className = 'overall-toxicity-alert toxic';
      toxicAlert.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> <span>¡ATENCIÓN! Se detectó lenguaje potencialmente ofensivo.</span>';
    } else {
      toxicAlert.className = 'overall-toxicity-alert safe';
      toxicAlert.innerHTML = '<i class="fa-solid fa-shield-halved"></i> <span>Texto limpio. No se detectaron categorías tóxicas.</span>';
    }
  }

  // ==========================================================================
  // TRUCK ALERT LOGIC
  // ==========================================================================

  // Image Presets Selection
  presetImgBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Remove active from all preset image buttons
      presetImgBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const src = btn.getAttribute('data-src');
      const requiresCors = btn.getAttribute('data-cors') === 'true';

      // Set CORS if loading from a remote Unsplash URL to prevent tainted canvas error
      if (requiresCors) {
        imagePreview.crossOrigin = 'anonymous';
      } else {
        imagePreview.removeAttribute('crossOrigin');
      }

      imagePreview.src = src;
      
      // Reset displays on image change to avoid confusion
      truckPlaceholder.classList.remove('hidden');
      truckResultsContent.classList.add('hidden');
      truckAlertBanner.classList.add('hidden');
    });
  });

  // Drag and Drop implementation
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    imageDropZone.addEventListener(eventName, preventDefaults, false);
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  ['dragenter', 'dragover'].forEach(eventName => {
    imageDropZone.addEventListener(eventName, () => {
      imageDropZone.classList.add('drag-over');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    imageDropZone.addEventListener(eventName, () => {
      imageDropZone.classList.remove('drag-over');
    }, false);
  });

  imageDropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleImageFiles(files);
  });

  imageInput.addEventListener('change', (e) => {
    handleImageFiles(e.target.files);
  });

  function handleImageFiles(files) {
    if (files.length === 0) return;
    
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecciona un archivo de imagen válido.');
      return;
    }

    // Deselect image presets
    presetImgBtns.forEach(b => b.classList.remove('active'));

    const reader = new FileReader();
    reader.onload = (e) => {
      // Local image does not need CORS configuration
      imagePreview.removeAttribute('crossOrigin');
      imagePreview.src = e.target.result;

      // Reset results on new load
      truckPlaceholder.classList.remove('hidden');
      truckResultsContent.classList.add('hidden');
      truckAlertBanner.classList.add('hidden');
    };
    reader.readAsDataURL(file);
  }

  // Image Classification Action
  btnAnalyzeTruck.addEventListener('click', async () => {
    if (!mobilenetModel) return;

    // Set Loading State
    btnAnalyzeTruck.disabled = true;
    const originalText = btnAnalyzeTruck.innerHTML;
    btnAnalyzeTruck.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Analizando...';
    
    // Safety check: wait until image is fully loaded
    if (!imagePreview.complete) {
      alert('La imagen aún se está cargando. Inténtalo de nuevo.');
      btnAnalyzeTruck.disabled = false;
      btnAnalyzeTruck.innerHTML = originalText;
      return;
    }

    try {
      // Classify the image using MobileNet
      const predictions = await mobilenetModel.classify(imagePreview);
      displayTruckResults(predictions);
    } catch (error) {
      console.error('Error classifying image:', error);
      alert('Error al analizar la imagen. Esto puede ocurrir si es una imagen remota y no tiene los encabezados CORS correspondientes.');
    } finally {
      // Restore Button State
      btnAnalyzeTruck.disabled = false;
      btnAnalyzeTruck.innerHTML = originalText;
    }
  });

  function displayTruckResults(predictions) {
    // Hide placeholder, show content
    truckPlaceholder.classList.add('hidden');
    truckResultsContent.classList.remove('hidden');

    // Clean predictions list
    predictionsContainer.innerHTML = '';

    let isTruckDetected = false;

    predictions.forEach(prediction => {
      const className = prediction.className.toLowerCase();
      const probability = prediction.probability;
      const probPercent = Math.round(probability * 100);

      // Check if className contains the word "truck" or associated heavy vehicles
      // (e.g. trailer, tractor, dump truck, transport, garbage truck)
      const matchesTruckWords = className.includes('truck') || 
                                className.includes('trailer') || 
                                className.includes('van') ||
                                className.includes('pickup');
      
      // We trigger the alert if there is a truck-like object with > 15% confidence
      if (matchesTruckWords && probability > 0.15) {
        isTruckDetected = true;
      }

      // Create list item card
      const item = document.createElement('div');
      item.className = `prediction-item ${matchesTruckWords && probability > 0.15 ? 'is-truck' : ''}`;

      const meta = document.createElement('div');
      meta.className = 'prediction-meta';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'prediction-name';
      nameSpan.innerHTML = matchesTruckWords 
        ? `<i class="fa-solid fa-truck"></i> ${prediction.className}` 
        : prediction.className;

      const pctSpan = document.createElement('span');
      pctSpan.className = 'prediction-percentage';
      pctSpan.textContent = `${probPercent}%`;

      meta.appendChild(nameSpan);
      meta.appendChild(pctSpan);
      item.appendChild(meta);

      const barBg = document.createElement('div');
      barBg.className = 'prediction-progress-bg';

      const barFill = document.createElement('div');
      barFill.className = 'prediction-progress-fill';
      
      // Apply different color to heavy vehicles detected
      if (matchesTruckWords && probability > 0.15) {
        barFill.style.background = 'var(--color-secondary)';
      } else {
        barFill.style.background = 'var(--color-primary)';
      }
      
      barFill.style.width = '0%'; // Start at 0 for animation

      barBg.appendChild(barFill);
      item.appendChild(barBg);
      
      predictionsContainer.appendChild(item);

      // Trigger animation on next frame
      setTimeout(() => {
        barFill.style.width = `${probPercent}%`;
      }, 50);
    });

    // Toggle truck alert banner
    if (isTruckDetected) {
      truckAlertBanner.classList.remove('hidden');
    } else {
      truckAlertBanner.classList.add('hidden');
    }
  }

  // ==========================================================================
  // RUN INITIALIZATION
  // ==========================================================================
  initModels();
});

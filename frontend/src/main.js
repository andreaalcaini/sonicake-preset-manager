/**
 * Sonicake Pedaliera Preset Manager - Main Application Entrypoint
 * Coordinates components, connections, shortcuts, and bidirectional hardware syncing.
 */

import { connection } from './core/connection.js';
import { presetEngine } from './core/preset-engine.js';

import { SignalChain } from './components/SignalChain.js';
import { ModuleEditor } from './components/ModuleEditor.js';
import { PresetList } from './components/PresetList.js';
import { PresetDropdown } from './components/PresetDropdown.js';
import { showUpdateBanner } from './components/UpdateBanner.js';
import { startUpdateChecks } from './services/update-check.js';
import { Tone3000Modal } from './components/Tone3000Modal.js';
import { DrumMachineModal } from './components/DrumMachineModal.js';
import { TunerModal } from './components/TunerModal.js';
import { SaveModal } from './components/SaveModal.js';
import { ExportModal } from './components/ExportModal.js';
import { SlotTransferModal } from './components/SlotTransferModal.js';
import { StageModeModal } from './components/StageModeModal.js';
import { ToneGeneratorModal } from './components/ToneGeneratorModal.js';
import { HelpModal } from './components/HelpModal.js';
import { SharePresetModal } from './components/SharePresetModal.js';
import { ImportBundleModal } from './components/ImportBundleModal.js';
import { SetlistModal } from './components/SetlistModal.js';
import { BackingTrackModal } from './components/BackingTrackModal.js';
import { CherryPiModal } from './components/CherryPiModal.js';
import { RemoteModal } from './components/RemoteModal.js';
import { GlobalSettingsModal } from './components/GlobalSettingsModal.js';
import { PedalView } from './components/PedalView.js';
import { firmware, firmwareLabel } from './core/firmware.js';
import { decodePresetBundle } from './utils/bundle-encoder.js';
import { FEATURES, applyFeatureFlags } from './config/features.js';
import { notify } from './components/ui-feedback.js';
import { tone3000 } from './services/tone3000.js';

class App {
  constructor() {
    this.initUI();
    this.initShortcuts();
    this.initDragAndDrop();
    this.checkSharedUrlOnLaunch();
  }

  /** Back from a TONE3000 redirect flow (/tone3000-callback.html → /?tone3000=1): finish it */
  async finishTone3000Redirect(tone3000Modal) {
    const params = new URLSearchParams(location.search);
    if (!params.has('tone3000')) return;
    params.delete('tone3000');
    history.replaceState(null, '', `${location.pathname}${params.toString() ? `?${params}` : ''}${location.hash}`);
    try {
      const result = await tone3000.completePendingRedirect();
      if (!result) return;
      if (result.toneId) {
        tone3000Modal.overlay.classList.add('active');
        await tone3000Modal.showSelectedTone(result.toneId);
      } else {
        tone3000Modal.openLibrary();
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  initUI() {
    // Features switched off for the published site (code kept, see config/features.js)
    applyFeatureFlags();

    // 1. Core UI Components
    const moduleEditor = new ModuleEditor(document.getElementById('moduleEditorArea'));
    const signalChain = new SignalChain(
      document.getElementById('signalChainRack'),
      (modId) => moduleEditor.setModule(modId)
    );
    const presetList = new PresetList(document.getElementById('presetSidebar'));

    // 2. Modals
    const tone3000Modal = new Tone3000Modal(document.getElementById('tone3000ModalOverlay'));
    const drumModal = new DrumMachineModal(document.getElementById('drumModalOverlay'));
    const tunerModal = new TunerModal(document.getElementById('tunerModalOverlay'));
    const saveModal = new SaveModal(document.getElementById('saveModalOverlay'));
    const exportModal = new ExportModal(document.getElementById('exportModalOverlay'));
    const slotTransferModal = new SlotTransferModal(document.getElementById('slotTransferModalOverlay'));
    const setlistModal = new SetlistModal(document.getElementById('setlistModalOverlay'));
    const backingTrackModal = new BackingTrackModal(document.getElementById('backingTrackModalOverlay'));
    const stageModeModal = new StageModeModal(document.getElementById('stageModalOverlay'), tunerModal, setlistModal);
    const toneGenModal = new ToneGeneratorModal(document.getElementById('toneGenModalOverlay'));
    const helpModal = new HelpModal(document.getElementById('helpModalOverlay'));
    const importBundleModal = new ImportBundleModal(document.getElementById('importBundleModalOverlay'));
    const shareModal = new SharePresetModal(document.getElementById('shareModalOverlay'), importBundleModal);
    const cherryPiModal = new CherryPiModal(document.getElementById('cherryPiModalOverlay'));
    this.cherryPiModal = cherryPiModal;
    const remoteModal = new RemoteModal(document.getElementById('remoteModalOverlay'));
    const globalsModal = new GlobalSettingsModal(document.getElementById('globalsModalOverlay'));

    const pedalView = new PedalView(document.getElementById('pedalViewOverlay'), {
      onSave: () => saveModal.open(),
      onDrum: () => drumModal.open(),
      onCherryPi: () => cherryPiModal.open(),
      skins: import.meta.env.DEV // the development page can show every firmware without a pedal
    });

    // Store references
    this.pedalView = pedalView;
    this.signalChain = signalChain;
    this.moduleEditor = moduleEditor;
    this.presetList = presetList;
    this.tone3000Modal = tone3000Modal;
    this.presetEngine = presetEngine; // (debug console and interface tests)
    this.firmware = firmware; // firmware found on the pedal (desktop app status, interface tests)
    this.connection = connection; // the desktop app (bridge.js) sends Control Change through it
    this.drumModal = drumModal;
    this.tunerModal = tunerModal;
    this.saveModal = saveModal;
    this.exportModal = exportModal;
    this.slotTransferModal = slotTransferModal;
    this.stageModeModal = stageModeModal;
    this.setlistModal = setlistModal;
    this.backingTrackModal = backingTrackModal;
    this.toneGenModal = toneGenModal;
    this.helpModal = helpModal;
    this.importBundleModal = importBundleModal;
    this.shareModal = shareModal;

    // TONE3000 sign-in finished as a full-page redirect (the popup was blocked)
    this.finishTone3000Redirect(tone3000Modal);

    // First visit: the name could be mistaken for an official Sonicake app
    try {
      if (!localStorage.getItem('sonicstudio_disclaimer_seen')) {
        localStorage.setItem('sonicstudio_disclaimer_seen', '1');
        notify('SonicStudio è un progetto indipendente e gratuito: non è un\'app ufficiale Sonicake e non è affiliato né approvato da Sonicake.', 'info', { duration: 12000 });
      }
    } catch (e) {}

    // 3. Header Preset Status Listeners
    const slotBadge = document.getElementById('headerSlotBadge');
    const presetNameText = document.getElementById('headerPresetName');
    const dirtyIndicator = document.getElementById('headerDirtyIndicator');

    const updateHeaderBanner = () => {
      slotBadge.textContent = presetEngine.getSlotCode(presetEngine.currentSlot);
      presetNameText.textContent = presetEngine.activePreset.name;
    };

    presetEngine.onStateChange(updateHeaderBanner);
    presetEngine.onSlotChange(updateHeaderBanner);
    presetEngine.onDirtyChange((isDirty) => {
      dirtyIndicator.classList.toggle('visible', isDirty);
    });

    // 4. Header Connection Buttons
    const connLed = document.getElementById('connectionLed');
    const connText = document.getElementById('connectionText');
    const btnConnectUsb = document.getElementById('connectUsbBtn');
    const btnConnectBle = document.getElementById('connectBleBtn');
    const btnDisconnect = document.getElementById('disconnectBtn');

    btnConnectUsb.addEventListener('click', async () => {
      try {
        await connection.connectUsb();
      } catch (err) {
        notify(`Connessione USB non riuscita: ${err.message}`, 'error');
      }
    });

    btnConnectBle.addEventListener('click', async () => {
      try {
        await connection.connectBle();
      } catch (err) {
        // Closing the browser's device chooser is not an error
        if (err?.name === 'NotFoundError' && /cancel/i.test(err.message)) return;
        notify(`Connessione Bluetooth non riuscita: ${err.message}`, 'error');
      }
    });

    btnDisconnect.addEventListener('click', () => {
      connection.disconnect({ forget: true });
    });

    const connBanner = document.getElementById('connBanner');
    const btnDisconnectMenu = document.getElementById('btnDisconnectMenu');
    btnDisconnectMenu?.addEventListener('click', () => connection.disconnect({ forget: true }));

    connection.onStatusChange((status) => {
      connLed.classList.toggle('connected', status.isConnected);
      connBanner?.classList.toggle('hidden', status.isConnected);
      btnDisconnectMenu?.classList.toggle('hidden', !status.isConnected);
      connText.textContent = status.isConnected
        ? `${status.type.toUpperCase()} · ${status.deviceName}`
        : 'Non connessa';

      if (status.isConnected) {
        // Auto sync all Clone Amps, User IRs, and 100 presets on connection, then tell which
        // firmware the pedal runs (stock, CherryPi, CFW 0.5): firmware-specific features follow it
        setTimeout(async () => {
          await presetEngine.runInitialSyncSequence();
          await new Promise(r => setTimeout(r, 1500));
          // Firmware first (CherryPi / CFW 0.5 decide what can be asked), then the global settings (12 10)
          if (connection.isConnected) {
            firmware.detect().catch(() => {}).then(() => presetEngine.readGlobalSettings().catch(() => {}));
          }
        }, 300);
      }
    });

    // Firmware found on the pedal: short form next to the connection, full label as tooltip
    firmware.onChange((info) => {
      if (!connection.isConnected) { connText.removeAttribute('title'); return; }
      const short = !info ? '' : info.kind === 'cherrypi' ? 'CherryPi' : info.kind === 'cfw05' ? info.cfwName : info.version || '';
      const base = `${connection.connectionType.toUpperCase()} · ${connection.deviceName}`;
      connText.textContent = short ? `${base} · ${short}` : base;
      if (info) connText.title = firmwareLabel(info); else connText.removeAttribute('title');
    });

    // Reconnect the pedal that was connected before the page was reloaded (one silent attempt),
    // once the whole UI (log console included) is set up
    setTimeout(() => connection.restoreLastConnection(), 0);

    // Tell the user when a newer version of the site has been published (published site only)
    startUpdateChecks(showUpdateBanner);

    // 5. Tool Action Buttons
    document.getElementById('btnSyncHardware').addEventListener('click', () => {
      if (!connection.isConnected) {
        notify('Collega prima la pedaliera via USB o Bluetooth.', 'warning');
        return;
      }
      presetEngine.runInitialSyncSequence();
    });

    document.getElementById('btnAbToggle')?.addEventListener('click', () => {
      presetEngine.toggleAB();
    });
    document.getElementById('btnAbToggleMobile')?.addEventListener('click', () => {
      presetEngine.toggleAB();
    });

    document.getElementById('btnUndo').addEventListener('click', () => {
      presetEngine.undo();
    });

    document.getElementById('btnRedo').addEventListener('click', () => {
      presetEngine.redo();
    });

    document.getElementById('btnOpenDrums').addEventListener('click', () => {
      drumModal.open();
    });

    document.getElementById('btnOpenTuner').addEventListener('click', () => {
      tunerModal.open();
    });

    document.getElementById('btnOpenTone3000').addEventListener('click', () => {
      tone3000Modal.open();
    });

    // Preset Deck Navigation (Prev / Next)
    document.getElementById('btnPrevSlot')?.addEventListener('click', () => {
      const cur = presetEngine.currentSlot;
      presetEngine.selectPreset(cur > 1 ? cur - 1 : 100);
    });

    document.getElementById('btnNextSlot')?.addEventListener('click', () => {
      const cur = presetEngine.currentSlot;
      presetEngine.selectPreset(cur < 100 ? cur + 1 : 1);
    });

    document.getElementById('btnOpenExport')?.addEventListener('click', () => {
      exportModal.open();
    });

    document.getElementById('btnOpenSlotTransfer')?.addEventListener('click', () => {
      slotTransferModal.open();
    });

    document.getElementById('btnOpenToneGen')?.addEventListener('click', () => {
      toneGenModal.open();
    });

    document.getElementById('btnOpenStage')?.addEventListener('click', () => {
      stageModeModal.open();
    });

    document.getElementById('btnOpenCherryPi')?.addEventListener('click', () => {
      cherryPiModal.open();
    });

    for (const id of ['btnOpenPedal', 'btnOpenPedalMenu']) {
      document.getElementById(id)?.addEventListener('click', () => pedalView.open());
    }

    document.getElementById('btnOpenRemote')?.addEventListener('click', () => {
      remoteModal.open();
    });

    document.getElementById('btnRandomPreset')?.addEventListener('click', async () => {
      try {
        const seed = await presetEngine.randomizePreset();
        notify(`Preset casuale (seme ${seed}): volumi limitati, niente è salvato. Annulla per tornare indietro.`, 'success');
      } catch (err) {
        notify(err.message, 'warning');
      }
    });

    document.getElementById('btnOpenGlobals')?.addEventListener('click', () => {
      globalsModal.open();
    });

    document.getElementById('btnOpenHelp')?.addEventListener('click', () => {
      helpModal.open();
    });

    document.getElementById('btnOpenSave')?.addEventListener('click', () => {
      saveModal.open();
    });

    const btnOpenShare = document.getElementById('btnOpenShare');
    if (btnOpenShare) {
      btnOpenShare.addEventListener('click', () => {
        this.shareModal.open();
      });
    }

    // Unified Tools Dropdown Toggle (Desktop & Mobile buttons)
    const btnToolsDropdown = document.getElementById('btnToolsDropdown');
    const btnToolsDropdownMobile = document.getElementById('btnToolsDropdownMobile');
    const toolsMenuDropdown = document.getElementById('toolsMenuDropdown');
    if (toolsMenuDropdown) {
      const toggleDropdown = (e) => {
        e.stopPropagation();
        toolsMenuDropdown.classList.toggle('hidden');
      };

      btnToolsDropdown?.addEventListener('click', toggleDropdown);
      btnToolsDropdownMobile?.addEventListener('click', toggleDropdown);

      document.addEventListener('click', (e) => {
        if (!toolsMenuDropdown.contains(e.target) && e.target !== btnToolsDropdown && e.target !== btnToolsDropdownMobile) {
          toolsMenuDropdown.classList.add('hidden');
        }
      });

      // Auto close dropdown when clicking any tool inside
      toolsMenuDropdown.querySelectorAll('button:not(#btnToggleFollowPedal)').forEach(btn => {
        btn.addEventListener('click', () => {
          toolsMenuDropdown.classList.add('hidden');
        });
      });
    }

    // "Segui i cambi preset della pedaliera" toggle
    const followSwitch = document.getElementById('followPedalSwitch');
    followSwitch?.classList.toggle('on', presetEngine.followPedalPresetChanges);
    document.getElementById('btnToggleFollowPedal')?.addEventListener('click', (e) => {
      e.stopPropagation(); // keep the menu open to show the new state
      presetEngine.setFollowPedalPresetChanges(!presetEngine.followPedalPresetChanges);
      followSwitch?.classList.toggle('on', presetEngine.followPedalPresetChanges);
    });

    // Mobile menu: undo / redo
    document.getElementById('btnUndoMenu')?.addEventListener('click', () => presetEngine.undo());
    document.getElementById('btnRedoMenu')?.addEventListener('click', () => presetEngine.redo());

    // Bottom tab bar (mobile / tablet)
    document.querySelectorAll('#bottomTabBar .sl-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        switch (tab.dataset.tab) {
          case 'effects':
            document.getElementById('workCanvas')?.scrollTo({ top: 0, behavior: 'smooth' });
            break;
          case 'tone3000': tone3000Modal.open(); break;
          case 'tuner': tunerModal.open(); break;
          case 'drum': drumModal.open(); break;
          case 'more':
            e.stopPropagation();
            document.getElementById('toolsMenuDropdown')?.classList.toggle('hidden');
            break;
        }
      });
    });

    // Mobile Tools menu buttons
    document.getElementById('btnOpenTunerMenuMobile')?.addEventListener('click', () => {
      tunerModal.open();
    });
    document.getElementById('btnOpenDrumsMenuMobile')?.addEventListener('click', () => {
      drumModal.open();
    });

    // Setlist Manager & Backing Track Player
    document.getElementById('btnOpenSetlist')?.addEventListener('click', () => {
      setlistModal.open();
    });
    document.getElementById('btnOpenBackingTrack')?.addEventListener('click', () => {
      backingTrackModal.open();
    });

    // PWA Install Prompt Handling
    let deferredInstallPrompt = null;
    const btnInstallPwa = document.getElementById('btnInstallPwa');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
    });

    btnInstallPwa?.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === 'accepted') {
          connection.log('SonicStudio installato come App nativa!', 'success');
        }
        deferredInstallPrompt = null;
      } else {
        notify("Per installare SonicStudio come App nativa:\n\n• Su Chrome / Edge PC: Clicca sull'icona di installazione nella barra degli indirizzi del browser.\n• Su Android / iOS: Apri il menu del browser e seleziona 'Aggiungi a schermata Home' / 'Installa app'.", 'info');
      }
    });

    // Register Service Worker for offline PWA operation
    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('/sw.js').catch(err => {
        console.warn('Service worker registration failed:', err);
      });
    }

    // Mobile Presets Sidebar Drawer Toggle
    const btnTogglePresetsMobile = document.getElementById('btnTogglePresetsMobile');
    const presetSidebar = document.getElementById('presetSidebar');
    const mobilePresetsBackdrop = document.getElementById('mobilePresetsBackdrop');
    if (btnTogglePresetsMobile && presetSidebar && mobilePresetsBackdrop) {
      const toggleDrawer = () => {
        const isClosed = presetSidebar.classList.contains('-translate-x-full');
        if (isClosed) {
          presetSidebar.classList.remove('-translate-x-full');
          mobilePresetsBackdrop.classList.remove('hidden');
        } else {
          presetSidebar.classList.add('-translate-x-full');
          mobilePresetsBackdrop.classList.add('hidden');
        }
      };
      btnTogglePresetsMobile.addEventListener('click', toggleDrawer);
      mobilePresetsBackdrop.addEventListener('click', toggleDrawer);

      const headerPresetClickArea = document.getElementById('headerPresetClickArea');
      if (headerPresetClickArea) {
        // Narrow screens: preset drawer. Desktop (list already visible): quick-switch dropdown
        const presetDropdown = new PresetDropdown(headerPresetClickArea);
        this.presetDropdown = presetDropdown;
        headerPresetClickArea.addEventListener('click', () => {
          if (window.innerWidth < 1024) toggleDrawer();
          else presetDropdown.toggle();
        });
        headerPresetClickArea.addEventListener('keydown', (e) => {
          if ((e.key === 'Enter' || e.key === ' ') && e.target === headerPresetClickArea) {
            e.preventDefault();
            headerPresetClickArea.click();
          }
        });
      }
    }

    // 6. Hardware SysEx Log Drawer
    const logDrawer = document.getElementById('logDrawer');
    const logToggleHeader = document.getElementById('logToggleHeader');
    const logContainer = document.getElementById('logContainer');

    logToggleHeader.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      logDrawer.classList.toggle('expanded');
    });

    const btnCopyLog = document.getElementById('btnCopyLog');
    btnCopyLog?.addEventListener('click', async () => {
      const text = [...logContainer.querySelectorAll('.log-line')].map(l => l.textContent).join('\n');
      try {
        await navigator.clipboard.writeText(text);
      } catch (_) {
        // Clipboard API unavailable (e.g. plain http on LAN): fall back to a hidden textarea
        const ta = Object.assign(document.createElement('textarea'), { value: text });
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      btnCopyLog.textContent = 'Copiato ✓';
      setTimeout(() => { btnCopyLog.textContent = 'Copia'; }, 1500);
    });
    document.getElementById('btnClearLog')?.addEventListener('click', () => {
      logContainer.innerHTML = '';
    });

    // Mobile: console drawer is hidden by default, toggled from the "Altro" sheet
    document.getElementById('btnToggleConsole')?.addEventListener('click', () => {
      const open = logDrawer.classList.toggle('console-open');
      logDrawer.classList.toggle('expanded', open);
    });

    connection.onLog(({ message, type, time }) => {
      const timeStr = time.toTimeString().split(' ')[0];
      const line = document.createElement('div');
      line.className = `log-line ${type}`;
      line.textContent = `[${timeStr}] ${message}`;
      logContainer.appendChild(line);
      logContainer.scrollTop = logContainer.scrollHeight;
    });
  }

  initShortcuts() {
    window.addEventListener('keydown', (e) => {
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName);

      // Ctrl + Shift + S: Share Preset
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        this.shareModal.open();
        return;
      }

      // Ctrl + S: Save Preset
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        this.saveModal.open();
        return;
      }

      // Ctrl + Z: Undo
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        if (!isInput) {
          e.preventDefault();
          presetEngine.undo();
        }
        return;
      }

      // Ctrl + Y or Ctrl + Shift + Z: Redo
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        if (!isInput) {
          e.preventDefault();
          presetEngine.redo();
        }
        return;
      }

      // Alt + A: Toggle A/B
      if (FEATURES.abCompare && e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        presetEngine.toggleAB();
        return;
      }

      // Alt + S: Open Setlist / Scaletta Live
      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        this.setlistModal.open();
        return;
      }

      // F: Toggle Stage Mode (when not typing in an input)
      if (!isInput && (e.key.toLowerCase() === 'f') && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (this.stageModeModal.isOpen()) {
          this.stageModeModal.close();
        } else {
          this.stageModeModal.open();
        }
        return;
      }

      // ?: Help guide (when not typing in an input)
      if (!isInput && e.key === '?') {
        e.preventDefault();
        this.helpModal.open();
        return;
      }
    });
  }

  async checkAvailableMidi() {
    try {
      const devices = await connection.getAvailableUsbDevices();
      const pedal = devices.find(d => d.name.toLowerCase().includes('smart box') || d.name.toLowerCase().includes('sonic'));
      if (pedal) {
        connection.log(`Pedaliera trovata su USB MIDI: "${pedal.name}"`, 'success');
      }
    } catch (e) {
      // Ignore initial probe error
    }
  }

  initDragAndDrop() {
    window.addEventListener('dragover', (e) => {
      e.preventDefault();
    });

    window.addEventListener('drop', (e) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;

      const isBundle = file.name.endsWith('.sonicbundle') || file.name.endsWith('.json');
      if (isBundle) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          try {
            const parsed = JSON.parse(evt.target.result);
            if (parsed && parsed.preset) {
              if (parsed.tone3000Model) {
                this.importBundleModal.open(parsed, () => {
                  connection.log(`Bundle "${parsed.preset.name}" importato con successo!`, 'success');
                });
              } else {
                presetEngine.applyPresetBundle(parsed, {});
                connection.log(`Bundle "${parsed.preset.name}" applicato!`, 'success');
              }
            }
          } catch (err) {
            console.error('Failed to parse dropped bundle:', err);
          }
        };
        reader.readAsText(file);
      }
    });
  }

  checkSharedUrlOnLaunch() {
    try {
      const hash = window.location.hash;
      if (!hash) return;

      if (hash.startsWith('#preset=') || hash.startsWith('#share=')) {
        connection.log('Rilevato preset condiviso da URL hash...', 'info');
        const bundle = decodePresetBundle(hash);

        if (bundle && bundle.preset) {
          setTimeout(() => {
            if (bundle.tone3000Model) {
              // Ask user for destination slot
              this.importBundleModal.open(bundle, (imported) => {
                connection.log(`Preset condiviso "${imported.preset.name}" caricato con successo!`, 'success');
              });
            } else {
              presetEngine.applyPresetBundle(bundle, {});
              connection.log(`Preset condiviso "${bundle.preset.name}" caricato con successo!`, 'success');
            }
            // Clean hash URL without triggering page reload
            window.history.replaceState(null, '', window.location.pathname);
          }, 350);
        }
      }
    } catch (e) {
      console.warn('Errore lettura preset condiviso da URL:', e);
    }
  }

  openTone3000ForReplacement(options) {
    if (this.tone3000Modal) {
      this.tone3000Modal.openForReplacement(options);
    }
  }
}

// Launch application on DOMContentLoaded
window.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});

// Cleanly release USB MIDI & BLE driver handles on page reload / unload
window.addEventListener('beforeunload', () => {
  if (connection && connection.isConnected) {
    connection.disconnect();
  }
});

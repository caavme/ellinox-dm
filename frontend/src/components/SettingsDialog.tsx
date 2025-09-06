// Comprehensive settings dialog component

import React, { useState, useEffect } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions,
    Button, Grid, Typography, Box, Tabs, Tab,
    TextField, Select, MenuItem, FormControl, InputLabel,
    Switch, FormControlLabel, Slider, Alert, Chip,
    Card, CardContent, CardHeader, Collapse, IconButton,
    Tooltip, Divider, FormGroup, FormHelperText,
    LinearProgress, Accordion, AccordionSummary, AccordionDetails
} from '@mui/material';
import {
    Settings as SettingsIcon,
    ExpandMore as ExpandIcon,
    Psychology as AIIcon,
    Storage as StorageIcon,
    SportsEsports as GameIcon,
    Computer as InterfaceIcon,
    TestTube as TestIcon,
    Refresh as RefreshIcon,
    RestoreFromTrash as ResetIcon,
    Check as CheckIcon,
    Error as ErrorIcon,
    Info as InfoIcon,
    Save as SaveIcon
} from '@mui/icons-material';
import toast from 'react-hot-toast';

interface SettingsDialogProps {
    open: boolean;
    onClose: () => void;
}

interface Settings {
    ai: {
        engine: string;
        model_name: string;
        temperature: number;
        max_tokens: number;
        base_url: string;
        api_key: string;
    };
    storage: {
        type: string;
        data_dir: string;
        backup_enabled: boolean;
        max_backups: number;
    };
    game: {
        auto_save: boolean;
        save_interval: number;
        dice_animation: boolean;
        verbose_combat: boolean;
        context_length: number;
    };
    interface: {
        web_debug: boolean;
        cli_colors: boolean;
        session_logging: boolean;
        theme: string;
    };
}

interface AvailableModels {
    ollama: string[];
    huggingface: string[];
}

const SettingsDialog: React.FC<SettingsDialogProps> = ({ open, onClose }) => {
    const [currentTab, setCurrentTab] = useState(0);
    const [settings, setSettings] = useState<Settings | null>(null);
    const [originalSettings, setOriginalSettings] = useState<Settings | null>(null);
    const [availableModels, setAvailableModels] = useState<AvailableModels | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
    const [aiEngineInfo, setAiEngineInfo] = useState<string>('');
    const [hasChanges, setHasChanges] = useState(false);

    // Load settings on open
    useEffect(() => {
        if (open) {
            loadSettings();
            loadAvailableModels();
        }
    }, [open]);

    // Check for changes
    useEffect(() => {
        if (settings && originalSettings) {
            setHasChanges(JSON.stringify(settings) !== JSON.stringify(originalSettings));
        }
    }, [settings, originalSettings]);

    const loadSettings = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/settings');
            const data = await response.json();

            if (response.ok) {
                setSettings(data.settings);
                setOriginalSettings(JSON.parse(JSON.stringify(data.settings)));
                setAiEngineInfo(data.ai_engine_info || 'Unknown');
            } else {
                toast.error(data.error || 'Failed to load settings');
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
            toast.error('Failed to connect to server');
        } finally {
            setLoading(false);
        }
    };

    const loadAvailableModels = async () => {
        try {
            const response = await fetch('/api/settings/available-models');
            const data = await response.json();

            if (response.ok) {
                setAvailableModels(data.models);
            }
        } catch (error) {
            console.error('Failed to load available models:', error);
        }
    };

    const handleSave = async () => {
        if (!settings || !hasChanges) return;

        setSaving(true);
        try {
            const response = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
            });

            const data = await response.json();

            if (response.ok) {
                toast.success('Settings saved successfully');
                setOriginalSettings(JSON.parse(JSON.stringify(settings)));
                setHasChanges(false);

                if (data.ai_engine_reinitialized) {
                    toast.success('AI engine reinitialized');
                    setTimeout(loadSettings, 1000);
                }
            } else {
                toast.error(data.error || 'Failed to save settings');
            }
        } catch (error) {
            console.error('Failed to save settings:', error);
            toast.error('Failed to save settings');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = async (section: string = 'all') => {
        if (!confirm(`Reset ${section === 'all' ? 'all settings' : section + ' settings'} to defaults?`)) {
            return;
        }

        setLoading(true);
        try {
            const response = await fetch('/api/settings/reset', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ section })
            });

            const data = await response.json();

            if (response.ok) {
                toast.success(data.message);
                loadSettings();
            } else {
                toast.error(data.error || 'Failed to reset settings');
            }
        } catch (error) {
            console.error('Failed to reset settings:', error);
            toast.error('Failed to reset settings');
        } finally {
            setLoading(false);
        }
    };

    const testAIConnection = async () => {
        setTesting(true);
        setTestResult(null);

        try {
            const response = await fetch('/api/settings/test-ai', { method: 'POST' });
            const data = await response.json();

            setTestResult({
                success: data.success || false,
                message: data.success ? (data.message || 'Test successful') : (data.error || 'Test failed')
            });

            if (data.success) {
                toast.success('AI connection test successful');
            } else {
                toast.error('AI connection test failed');
            }
        } catch (error) {
            console.error('Failed to test AI connection:', error);
            setTestResult({
                success: false,
                message: 'Failed to connect to server'
            });
            toast.error('Failed to test AI connection');
        } finally {
            setTesting(false);
        }
    };

    const updateSetting = (section: keyof Settings, key: string, value: any) => {
        if (!settings) return;

        setSettings({
            ...settings,
            [section]: {
                ...settings[section],
                [key]: value
            }
        });
    };

    const handleClose = () => {
        if (hasChanges) {
            if (!confirm('You have unsaved changes. Are you sure you want to close?')) {
                return;
            }
        }
        onClose();
    };

    // Show loading state
    if (loading && !settings) {
        return (
            <Dialog open={open} maxWidth="md" fullWidth>
                <DialogContent>
                    <Box display="flex" alignItems="center" justifyContent="center" p={4}>
                        <Box textAlign="center">
                            <LinearProgress sx={{ width: '100%', mb: 2 }} />
                            <Typography>Loading settings...</Typography>
                        </Box>
                    </Box>
                </DialogContent>
            </Dialog>
        );
    }

    // Show error state if settings failed to load
    if (!settings && !loading) {
        return (
            <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
                <DialogTitle>Settings Error</DialogTitle>
                <DialogContent>
                    <Alert severity="error">
                        Failed to load settings. Please check your server connection.
                    </Alert>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose}>Close</Button>
                    <Button onClick={loadSettings} variant="contained">
                        Retry
                    </Button>
                </DialogActions>
            </Dialog>
        );
    }

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="lg"
            fullWidth
            PaperProps={{
                sx: {
                    backgroundColor: 'rgba(0, 0, 0, 0.95)',
                    color: 'white',
                    minHeight: '70vh'
                }
            }}
        >
            <DialogTitle>
                <Box display="flex" alignItems="center">
                    <SettingsIcon sx={{ mr: 1 }} />
                    <Typography variant="h5">Application Settings</Typography>
                    {hasChanges && (
                        <Chip
                            label="Unsaved Changes"
                            color="warning"
                            size="small"
                            sx={{ ml: 2 }}
                        />
                    )}
                </Box>
            </DialogTitle>

            <DialogContent sx={{ p: 0 }}>
                <Tabs
                    value={currentTab}
                    onChange={(_, value) => setCurrentTab(value)}
                    variant="scrollable"
                    sx={{ borderBottom: 1, borderColor: 'divider' }}
                >
                    <Tab icon={<AIIcon />} label="AI Engine" />
                    <Tab icon={<GameIcon />} label="Game" />
                    <Tab icon={<StorageIcon />} label="Storage" />
                    <Tab icon={<InterfaceIcon />} label="Interface" />
                </Tabs>

                <Box sx={{ p: 2 }}>
                    {/* Tab Content */}
                    {currentTab === 0 && settings && (
                        <Box>
                            <Alert severity="info" sx={{ mb: 3 }}>
                                <Typography variant="body2">
                                    <strong>Current Engine:</strong> {aiEngineInfo}
                                </Typography>
                            </Alert>

                            <Typography variant="h6" gutterBottom>
                                AI Engine Configuration
                            </Typography>

                            <Grid container spacing={3}>
                                <Grid item xs={12} md={6}>
                                    <FormControl fullWidth>
                                        <InputLabel>AI Engine</InputLabel>
                                        <Select
                                            value={settings.ai.engine}
                                            label="AI Engine"
                                            onChange={(e) => updateSetting('ai', 'engine', e.target.value)}
                                        >
                                            <MenuItem value="ollama">Ollama (Local)</MenuItem>
                                            <MenuItem value="huggingface">Hugging Face (API)</MenuItem>
                                        </Select>
                                        <FormHelperText>
                                            Ollama runs locally, Hugging Face uses cloud API
                                        </FormHelperText>
                                    </FormControl>
                                </Grid>

                                <Grid item xs={12} md={6}>
                                    <FormControl fullWidth>
                                        <InputLabel>Model</InputLabel>
                                        <Select
                                            value={settings.ai.model_name}
                                            label="Model"
                                            onChange={(e) => updateSetting('ai', 'model_name', e.target.value)}
                                        >
                                            {availableModels?.[settings.ai.engine as keyof AvailableModels]?.map(model => (
                                                <MenuItem key={model} value={model}>{model}</MenuItem>
                                            ))}
                                        </Select>
                                        <FormHelperText>
                                            Different models have different capabilities
                                        </FormHelperText>
                                    </FormControl>
                                </Grid>

                                {settings.ai.engine === 'ollama' && (
                                    <Grid item xs={12}>
                                        <TextField
                                            fullWidth
                                            label="Ollama Base URL"
                                            value={settings.ai.base_url}
                                            onChange={(e) => updateSetting('ai', 'base_url', e.target.value)}
                                            placeholder="http://localhost:11434"
                                            helperText="URL where Ollama is running"
                                        />
                                    </Grid>
                                )}

                                {settings.ai.engine === 'huggingface' && (
                                    <Grid item xs={12}>
                                        <TextField
                                            fullWidth
                                            label="Hugging Face API Key"
                                            type="password"
                                            value={settings.ai.api_key === '***' ? '' : settings.ai.api_key}
                                            onChange={(e) => updateSetting('ai', 'api_key', e.target.value)}
                                            placeholder="hf_..."
                                            helperText="Get your API key from huggingface.co/settings/tokens"
                                        />
                                    </Grid>
                                )}

                                <Grid item xs={12}>
                                    <Typography gutterBottom>
                                        Temperature: {settings.ai.temperature}
                                        <Tooltip title="Controls randomness. Lower = focused, Higher = creative">
                                            <InfoIcon sx={{ ml: 1, fontSize: 16 }} />
                                        </Tooltip>
                                    </Typography>
                                    <Slider
                                        value={settings.ai.temperature}
                                        onChange={(_, value) => updateSetting('ai', 'temperature', value)}
                                        min={0.1}
                                        max={2.0}
                                        step={0.1}
                                        marks={[
                                            { value: 0.1, label: 'Focused' },
                                            { value: 0.8, label: 'Balanced' },
                                            { value: 1.5, label: 'Creative' },
                                            { value: 2.0, label: 'Chaotic' }
                                        ]}
                                    />
                                </Grid>

                                <Grid item xs={12}>
                                    <Typography gutterBottom>
                                        Max Tokens: {settings.ai.max_tokens}
                                        <Tooltip title="Maximum length of AI responses">
                                            <InfoIcon sx={{ ml: 1, fontSize: 16 }} />
                                        </Tooltip>
                                    </Typography>
                                    <Slider
                                        value={settings.ai.max_tokens}
                                        onChange={(_, value) => updateSetting('ai', 'max_tokens', value)}
                                        min={128}
                                        max={2048}
                                        step={64}
                                        marks={[
                                            { value: 128, label: 'Short' },
                                            { value: 512, label: 'Medium' },
                                            { value: 1024, label: 'Long' },
                                            { value: 2048, label: 'Very Long' }
                                        ]}
                                    />
                                </Grid>
                            </Grid>

                            <Box mt={3} display="flex" alignItems="center" gap={2}>
                                <Button
                                    variant="outlined"
                                    onClick={testAIConnection}
                                    disabled={testing}
                                    startIcon={testing ? <RefreshIcon /> : <TestIcon />}
                                >
                                    {testing ? 'Testing...' : 'Test AI Connection'}
                                </Button>

                                {testResult && (
                                    <Chip
                                        icon={testResult.success ? <CheckIcon /> : <ErrorIcon />}
                                        label={testResult.message}
                                        color={testResult.success ? 'success' : 'error'}
                                        size="small"
                                    />
                                )}

                                <Button
                                    size="small"
                                    onClick={() => handleReset('ai')}
                                    startIcon={<ResetIcon />}
                                >
                                    Reset AI Settings
                                </Button>
                            </Box>
                        </Box>
                    )}

                    {/* Game Settings Tab */}
                    {currentTab === 1 && settings && (
                        <Box>
                            <Typography variant="h6" gutterBottom>
                                Gameplay Settings
                            </Typography>

                            <Grid container spacing={3}>
                                <Grid item xs={12}>
                                    <Typography gutterBottom>
                                        Context Length: {settings.game.context_length} characters
                                        <Tooltip title="How much game history to include in AI context">
                                            <InfoIcon sx={{ ml: 1, fontSize: 16 }} />
                                        </Tooltip>
                                    </Typography>
                                    <Slider
                                        value={settings.game.context_length}
                                        onChange={(_, value) => updateSetting('game', 'context_length', value)}
                                        min={500}
                                        max={8000}
                                        step={250}
                                        marks={[
                                            { value: 500, label: 'Short' },
                                            { value: 2000, label: 'Medium' },
                                            { value: 4000, label: 'Long' },
                                            { value: 8000, label: 'Very Long' }
                                        ]}
                                    />
                                    <FormHelperText>
                                        Longer context provides more detail but may slow AI responses
                                    </FormHelperText>
                                </Grid>

                                <Grid item xs={12}>
                                    <FormGroup>
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={settings.game.dice_animation}
                                                    onChange={(e) => updateSetting('game', 'dice_animation', e.target.checked)}
                                                />
                                            }
                                            label="Dice Roll Animations"
                                        />
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={settings.game.verbose_combat}
                                                    onChange={(e) => updateSetting('game', 'verbose_combat', e.target.checked)}
                                                />
                                            }
                                            label="Verbose Combat Descriptions"
                                        />
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={settings.game.auto_save}
                                                    onChange={(e) => updateSetting('game', 'auto_save', e.target.checked)}
                                                />
                                            }
                                            label="Enable Auto-Save"
                                        />
                                    </FormGroup>
                                </Grid>

                                {settings.game.auto_save && (
                                    <Grid item xs={12}>
                                        <Typography gutterBottom>
                                            Save Interval: {settings.game.save_interval} seconds
                                        </Typography>
                                        <Slider
                                            value={settings.game.save_interval}
                                            onChange={(_, value) => updateSetting('game', 'save_interval', value)}
                                            min={60}
                                            max={1800}
                                            step={60}
                                            marks={[
                                                { value: 60, label: '1m' },
                                                { value: 300, label: '5m' },
                                                { value: 600, label: '10m' },
                                                { value: 1800, label: '30m' }
                                            ]}
                                        />
                                    </Grid>
                                )}
                            </Grid>

                            <Box mt={3}>
                                <Button
                                    size="small"
                                    onClick={() => handleReset('game')}
                                    startIcon={<ResetIcon />}
                                >
                                    Reset Game Settings
                                </Button>
                            </Box>
                        </Box>
                    )}

                    {/* Storage Settings Tab */}
                    {currentTab === 2 && settings && (
                        <Box>
                            <Typography variant="h6" gutterBottom>
                                Storage Configuration
                            </Typography>

                            <Grid container spacing={3}>
                                <Grid item xs={12} md={6}>
                                    <FormControl fullWidth>
                                        <InputLabel>Storage Type</InputLabel>
                                        <Select
                                            value={settings.storage.type}
                                            label="Storage Type"
                                            onChange={(e) => updateSetting('storage', 'type', e.target.value)}
                                        >
                                            <MenuItem value="json">JSON Files</MenuItem>
                                            <MenuItem value="sqlite">SQLite Database</MenuItem>
                                        </Select>
                                        <FormHelperText>
                                            JSON is simpler, SQLite better for large campaigns
                                        </FormHelperText>
                                    </FormControl>
                                </Grid>

                                <Grid item xs={12} md={6}>
                                    <TextField
                                        fullWidth
                                        label="Data Directory"
                                        value={settings.storage.data_dir}
                                        onChange={(e) => updateSetting('storage', 'data_dir', e.target.value)}
                                        helperText="Directory where campaign data is stored"
                                    />
                                </Grid>

                                <Grid item xs={12}>
                                    <FormControlLabel
                                        control={
                                            <Switch
                                                checked={settings.storage.backup_enabled}
                                                onChange={(e) => updateSetting('storage', 'backup_enabled', e.target.checked)}
                                            />
                                        }
                                        label="Enable Automatic Backups"
                                    />
                                </Grid>

                                {settings.storage.backup_enabled && (
                                    <Grid item xs={12}>
                                        <Typography gutterBottom>
                                            Maximum Backups: {settings.storage.max_backups}
                                        </Typography>
                                        <Slider
                                            value={settings.storage.max_backups}
                                            onChange={(_, value) => updateSetting('storage', 'max_backups', value)}
                                            min={1}
                                            max={50}
                                            step={1}
                                            marks={[
                                                { value: 1, label: '1' },
                                                { value: 10, label: '10' },
                                                { value: 25, label: '25' },
                                                { value: 50, label: '50' }
                                            ]}
                                        />
                                    </Grid>
                                )}
                            </Grid>

                            <Box mt={3}>
                                <Button
                                    size="small"
                                    onClick={() => handleReset('storage')}
                                    startIcon={<ResetIcon />}
                                >
                                    Reset Storage Settings
                                </Button>
                            </Box>
                        </Box>
                    )}

                    {/* Interface Settings Tab */}
                    {currentTab === 3 && settings && (
                        <Box>
                            <Typography variant="h6" gutterBottom>
                                Interface Configuration
                            </Typography>

                            <Grid container spacing={3}>
                                <Grid item xs={12} md={6}>
                                    <FormControl fullWidth>
                                        <InputLabel>Theme</InputLabel>
                                        <Select
                                            value={settings.interface.theme}
                                            label="Theme"
                                            onChange={(e) => updateSetting('interface', 'theme', e.target.value)}
                                        >
                                            <MenuItem value="dark">Dark</MenuItem>
                                            <MenuItem value="light">Light</MenuItem>
                                            <MenuItem value="auto">Auto</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Grid>

                                <Grid item xs={12}>
                                    <FormGroup>
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={settings.interface.web_debug}
                                                    onChange={(e) => updateSetting('interface', 'web_debug', e.target.checked)}
                                                />
                                            }
                                            label="Web Debug Mode"
                                        />
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={settings.interface.cli_colors}
                                                    onChange={(e) => updateSetting('interface', 'cli_colors', e.target.checked)}
                                                />
                                            }
                                            label="CLI Colors (Server Console)"
                                        />
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={settings.interface.session_logging}
                                                    onChange={(e) => updateSetting('interface', 'session_logging', e.target.checked)}
                                                />
                                            }
                                            label="Session Logging"
                                        />
                                    </FormGroup>
                                </Grid>
                            </Grid>

                            <Box mt={3}>
                                <Button
                                    size="small"
                                    onClick={() => handleReset('interface')}
                                    startIcon={<ResetIcon />}
                                >
                                    Reset Interface Settings
                                </Button>
                            </Box>
                        </Box>
                    )}
                </Box>
            </DialogContent>

            <DialogActions sx={{ p: 3, gap: 1 }}>
                <Button onClick={handleClose}>
                    Cancel
                </Button>
                <Button
                    onClick={() => handleReset('all')}
                    startIcon={<ResetIcon />}
                    color="warning"
                >
                    Reset All
                </Button>
                <Button
                    onClick={handleSave}
                    variant="contained"
                    disabled={!hasChanges || saving}
                    startIcon={saving ? <RefreshIcon /> : <SaveIcon />}
                >
                    {saving ? 'Saving...' : 'Save Changes'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default SettingsDialog;
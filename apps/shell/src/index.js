// Async boundary: shared dependencies (React) are negotiated before any
// app code runs. Without it you get
// "Shared module is not available for eager consumption".
import('./bootstrap');

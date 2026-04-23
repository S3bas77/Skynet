import { Provider } from 'react-redux';
import { store } from './store/store';

function App() {
  return (
    <Provider store={store}>
      <div>
        <h1>SkyNet</h1>
        <p>Frontend funcionando </p>
      </div>
    </Provider>
  );
}

export default App;
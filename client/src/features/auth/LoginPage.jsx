import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ApiError } from '../../api/client.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { homeFor } from '../../auth/roles.js';
import Field from '../../components/Field.jsx';
import { usePageTitle } from '../../hooks/usePageTitle.js';

function validate({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = 'E-mail is required.';
  if (!password) errors.password = 'Password is required.';
  return errors;
}

export default function LoginPage() {
  usePageTitle('Sign in');
  const { user, signIn, notice } = useAuth();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [pending, setPending] = useState(false);
  const [tried, setTried] = useState(false);

  // Signed in (also right after submitting): go back to the screen the user was heading to, or to the role's home.
  if (user) return <Navigate to={location.state?.from ?? homeFor(user.role)} replace />;

  function change(event) {
    const next = { ...values, [event.target.name]: event.target.value };
    setValues(next);
    if (tried) setErrors(validate(next)); // after the first try, messages follow the typing
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    setTried(true);
    setFormError('');
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setPending(true);
    try {
      await signIn(values.email.trim(), values.password); // the Navigate above takes over
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors(err.fields);
      else setFormError(err.message || 'Something went wrong. Try again.');
      setPending(false);
    }
  }

  return (
    <div className="row justify-content-center">
      <div className="col-12 col-md-8 col-lg-5">
        <h1 className="h2">Sign in</h1>
        {notice && (
          <div role="alert" className="alert alert-warning">
            {notice}
          </div>
        )}
        {formError && (
          <div role="alert" className="alert alert-danger">
            {formError}
          </div>
        )}
        <form onSubmit={submit} noValidate>
          <Field
            label="E-mail"
            name="email"
            type="email"
            autoComplete="username"
            value={values.email}
            onChange={change}
            error={errors.email}
          />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={change}
            error={errors.password}
          />
          <button type="submit" className="btn btn-primary w-100" disabled={pending}>
            {pending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}

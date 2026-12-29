// Package apperr separates messages that are safe to show a visitor from the
// technical details that belong only in the server log.
package apperr

import "errors"

type UserError struct {
	Message string
	Cause   error
}

func (e *UserError) Error() string {
	if e.Cause != nil {
		return e.Message + ": " + e.Cause.Error()
	}
	return e.Message
}

func (e *UserError) Unwrap() error { return e.Cause }

func New(message string) error { return &UserError{Message: message} }

func Wrap(message string, cause error) error { return &UserError{Message: message, Cause: cause} }

// Message returns the visitor-safe text for err, or fallback when err has none.
func Message(err error, fallback string) string {
	var ue *UserError
	if errors.As(err, &ue) {
		return ue.Message
	}
	return fallback
}

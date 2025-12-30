package utils

import (
	"crypto/rand"
	"math/big"
)

type OtpGenerator interface {
	GenerateOtp() string
}

type SimpleOtpGenerator struct {
	length int
}

func NewSimpleOtpGenerator(length int) OtpGenerator {
	return &SimpleOtpGenerator{length: length}
}

func (g *SimpleOtpGenerator) GenerateOtp() string {
	const digits = "0123456789"
	otp := make([]byte, g.length)

	for i := range otp {
		num, err := rand.Int(rand.Reader, big.NewInt(int64(len(digits))))
		if err != nil {
			// Fallback to pseudo-random if crypto/rand fails
			num = big.NewInt(int64(i % len(digits)))
		}
		otp[i] = digits[num.Int64()]
	}

	return string(otp)
}
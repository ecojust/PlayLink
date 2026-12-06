/** Shared Android identity derived from the desktop release version. No Android SDK required. */
final class ReleaseVersion {
    static Map<String, Object> parse(Object value) {
        if (!(value instanceof String) || value.length() > 32) {
            throw new IllegalArgumentException('Release version must be a stable major.minor.patch string')
        }
        def match = value =~ /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/
        if (!match.matches()) {
            throw new IllegalArgumentException('Release version must be stable semver without leading zeros')
        }
        BigInteger major = new BigInteger(match[0][1])
        BigInteger minor = new BigInteger(match[0][2])
        BigInteger patch = new BigInteger(match[0][3])
        if (minor > 999 || patch > 999) {
            throw new IllegalArgumentException('Release minor and patch components must not exceed 999')
        }
        BigInteger code = major * 1000000 + minor * 1000 + patch
        if (code < 1 || code > 2100000000) {
            throw new IllegalArgumentException('Release version exceeds Android versionCode range 1..2100000000')
        }
        return [name: value, code: code.intValueExact()]
    }
}

plugins { id("com.android.application") }

android {
    namespace = "com.citycentercallcenter"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.citycentercallcenter.staging"
        minSdk = 23
        targetSdk = 35
        versionCode = 97
        versionName = "5.62-repeatable-modifiers-staging"
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("com.sunmi:printerlibrary:1.0.24")
}

plugins { id("com.android.application") }

android {
    namespace = "com.citycentercallcenter"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.citycentercallcenter.staging"
        minSdk = 23
        targetSdk = 35
        versionCode = 105
        versionName = "5.70-approved-order-popup-staging"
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
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20250517")
    implementation("com.sunmi:printerlibrary:1.0.24")
}
